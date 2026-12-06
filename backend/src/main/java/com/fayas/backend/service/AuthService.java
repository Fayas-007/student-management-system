package com.fayas.backend.service;

import com.fayas.backend.dto.request.EmailRequest;
import com.fayas.backend.dto.request.LoginRequest;
import com.fayas.backend.dto.request.RegisterRequest;
import com.fayas.backend.dto.request.ResetPasswordRequest;
import com.fayas.backend.dto.request.VerifyEmailRequest;
import com.fayas.backend.dto.response.LoginResponse;
import com.fayas.backend.dto.response.UserResponse;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.fayas.backend.dto.request.GoogleLoginRequest;
import java.util.UUID;
import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final VerificationService verificationService;
    private final GoogleTokenVerifier googleTokenVerifier;

    public AuthService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            VerificationService verificationService,
            GoogleTokenVerifier googleTokenVerifier) {

        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.verificationService = verificationService;
        this.googleTokenVerifier = googleTokenVerifier;
    }

    public UserResponse register(RegisterRequest request) {

        String email = request.email().trim().toLowerCase();

        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Email already exists");
        }

        User user = new User();

        user.setEmail(email);
        user.setPasswordHash(
                passwordEncoder.encode(request.password()));

        // SECURITY: public registration always creates a STUDENT.
        user.setRole("STUDENT");
        user.setEmailVerified(false);

        User savedUser = userRepository.save(user);

        Student student = new Student();

        student.setUser(savedUser);
        student.setFirstName(request.firstName().trim());
        student.setLastName(request.lastName().trim());
        student.setEmail(savedUser.getEmail());

        studentRepository.save(student);

        verificationService.send(savedUser, VerificationService.VERIFY_EMAIL);

        UserResponse response = new UserResponse();

        response.setId(savedUser.getId());
        response.setEmail(savedUser.getEmail());
        response.setRole(savedUser.getRole());
        response.setCreatedAt(savedUser.getCreatedAt());

        return response;
    }

    public LoginResponse login(LoginRequest request) {

        User user = findUser(request.email())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"));

        if (!passwordEncoder.matches(
                request.password(),
                user.getPasswordHash())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password");
        }

        // Checked after the password so we never reveal account state
        // to someone who doesn't know the password.
        if (!user.isEmailVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "EMAIL_NOT_VERIFIED");
        }

        return buildLoginResponse(user);
    }

    public LoginResponse verifyEmail(VerifyEmailRequest request) {

        User user = findUser(request.email())
                .orElseThrow(this::invalidCode);

        verificationService.verify(
                user, VerificationService.VERIFY_EMAIL, request.code());

        user.setEmailVerified(true);
        userRepository.save(user);

        // Verified: log them straight in.
        return buildLoginResponse(user);
    }

    public void resendCode(EmailRequest request) {

        findUser(request.email())
                .filter(u -> !u.isEmailVerified())
                .ifPresent(u -> verificationService.send(
                        u, VerificationService.VERIFY_EMAIL));
    }

    public void forgotPassword(EmailRequest request) {

        // Always succeeds from the caller's point of view,
        // so nobody can probe which emails exist.
        findUser(request.email()).ifPresent(u -> {
            try {
                verificationService.send(u, VerificationService.RESET_PASSWORD);
            } catch (ResponseStatusException ignored) {
                // cooldown hit: stay silent
            }
        });
    }

    public void resetPassword(ResetPasswordRequest request) {

        User user = findUser(request.email())
                .orElseThrow(this::invalidCode);

        verificationService.verify(
                user, VerificationService.RESET_PASSWORD, request.code());

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        // They proved they own the mailbox.
        user.setEmailVerified(true);
        userRepository.save(user);

        // Force every device to log in again.
        refreshTokenService.revokeAll(user.getId());
    }

    public LoginResponse googleLogin(GoogleLoginRequest request) {

        GoogleTokenVerifier.GoogleProfile profile = googleTokenVerifier.verify(request.idToken());

        User user = userRepository.findByEmail(profile.email()).orElse(null);

        if (user == null) {
            user = new User();
            user.setEmail(profile.email());
            // Google accounts have no password: store an unguessable one.
            user.setPasswordHash(
                    passwordEncoder.encode(UUID.randomUUID().toString()));
            user.setRole("STUDENT");
            user.setAuthProvider("GOOGLE");
            user.setGoogleId(profile.subject());
            user.setEmailVerified(true);
            user = userRepository.save(user);

            Student student = new Student();
            student.setUser(user);
            student.setFirstName(
                    profile.givenName() != null
                            ? profile.givenName()
                            : profile.email().split("@")[0]);
            student.setLastName(
                    profile.familyName() != null ? profile.familyName() : "");
            student.setEmail(user.getEmail());
            studentRepository.save(student);

        } else {
            // Existing account with the same email: link it to this Google account.
            if (user.getGoogleId() == null) {
                user.setGoogleId(profile.subject());
            } else if (!profile.subject().equals(user.getGoogleId())) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Google sign-in failed");
            }

            user.setEmailVerified(true);
            userRepository.save(user);
        }

        return buildLoginResponse(user);
    }

    public LoginResponse refresh(String rawRefreshToken) {

        Long userId = refreshTokenService.consume(rawRefreshToken);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid refresh token"));

        return buildLoginResponse(user);
    }

    public void logout(String rawRefreshToken) {
        refreshTokenService.revoke(rawRefreshToken);
    }

    public UserResponse getCurrentUser(
            Authentication authentication) {

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        UserResponse response = new UserResponse();

        response.setId(user.getId());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());
        response.setCreatedAt(user.getCreatedAt());

        return response;
    }

    // Lowercase first (what register stores), then exactly as typed
    // (accounts made before lowercase normalizing).
    private Optional<User> findUser(String rawEmail) {
        String raw = rawEmail.trim();
        return userRepository.findByEmail(raw.toLowerCase())
                .or(() -> userRepository.findByEmail(raw));
    }

    private ResponseStatusException invalidCode() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid or expired code");
    }

    private LoginResponse buildLoginResponse(User user) {

        LoginResponse response = new LoginResponse();

        response.setToken(jwtService.generateToken(user.getEmail()));
        response.setRefreshToken(refreshTokenService.issue(user.getId()));
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());

        return response;
    }
}