package com.fayas.backend.service;

import com.fayas.backend.dto.request.LoginRequest;
import com.fayas.backend.dto.request.RegisterRequest;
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

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService) {

        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    public UserResponse register(RegisterRequest request) {

        // Field rules (blank, email format, password length) are checked
        // by @Valid in the controller before we get here.

        String email = request.email().trim().toLowerCase();

        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Email already exists");
        }

        User user = new User();

        user.setEmail(email);
        user.setPasswordHash(
                passwordEncoder.encode(request.password())
        );

        // SECURITY: public registration always creates a STUDENT.
        // RegisterRequest has no role field on purpose.
        // Admins and teachers are created via /api/users (ADMIN only).
        user.setRole("STUDENT");

        User savedUser = userRepository.save(user);

        Student student = new Student();

        student.setUser(savedUser);
        student.setFirstName(request.firstName().trim());
        student.setLastName(request.lastName().trim());
        student.setEmail(savedUser.getEmail());

        studentRepository.save(student);

        UserResponse response = new UserResponse();

        response.setId(savedUser.getId());
        response.setEmail(savedUser.getEmail());
        response.setRole(savedUser.getRole());
        response.setCreatedAt(savedUser.getCreatedAt());

        return response;
    }

    public LoginResponse login(LoginRequest request) {

        String rawEmail = request.email().trim();
        String normalized = rawEmail.toLowerCase();

        // Try the lowercase email first (what register stores now),
        // then the email exactly as typed (accounts made before the fix).
        User user = userRepository.findByEmail(normalized)
                .or(() -> userRepository.findByEmail(rawEmail))
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Invalid email or password"
                        )
                );

        if (!passwordEncoder.matches(
                request.password(),
                user.getPasswordHash())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        return buildLoginResponse(user);
    }

    public LoginResponse refresh(String rawRefreshToken) {

        Long userId = refreshTokenService.consume(rawRefreshToken);

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Invalid refresh token")
                );

        return buildLoginResponse(user);
    }

    public void logout(String rawRefreshToken) {
        refreshTokenService.revoke(rawRefreshToken);
    }

    public UserResponse getCurrentUser(
            Authentication authentication) {

        String email = authentication.getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "User not found")
                );

        UserResponse response = new UserResponse();

        response.setId(user.getId());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());
        response.setCreatedAt(user.getCreatedAt());

        return response;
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