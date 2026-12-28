package com.fayas.backend.service;

import org.springframework.data.domain.Page;
import java.util.HashMap;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.dto.request.UserRequest;
import com.fayas.backend.dto.response.UserResponse;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TeacherRepository teacherRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final DepartmentRepository departmentRepository;
    private final StudentWorkGuard workGuard;
    private final NotificationService notificationService;
    private final EmailService emailService;

    public UserService(
            UserRepository userRepository,
            StudentRepository studentRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            TeacherRepository teacherRepository,
            EnrollmentRepository enrollmentRepository,
            DepartmentRepository departmentRepository,
            StudentWorkGuard workGuard,
            NotificationService notificationService,
            EmailService emailService) {

        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.teacherRepository = teacherRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.departmentRepository = departmentRepository;
        this.workGuard = workGuard;
        this.notificationService = notificationService;
        this.emailService = emailService;
    }

    // =========================
    // GET ALL USERS
    // =========================
    public List<UserResponse> getAllUsers() {

        return toResponses(userRepository.findAll());
    }

    // =========================
    // ONE PAGE OF USERS
    // =========================
    private static final Map<String, List<String>> SORT_COLUMNS = Map.of(
            "name", List.of("coalesce(t.firstName, s.firstName, u.email)",
                    "coalesce(t.lastName, s.lastName, '')"),
            "email", List.of("u.email"),
            "role", List.of("u.role", "u.email"),
            "createdAt", List.of("u.createdAt"));

    private static final List<String> STATES = List.of("waiting", "approved");

    // state "waiting": made by the person, email confirmed, not approved yet.
    public PageResponse<UserResponse> getUsers(PageParams params, String role, String state) {

        String wantedState = state == null || state.isBlank() ? null : state;

        if (wantedState != null && !STATES.contains(wantedState)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "state must be one of: approved, waiting");
        }

        String wantedRole = role == null || role.isBlank() ? null : normalizeRole(role);

        Page<User> page = userRepository.search(params.pattern(), wantedRole, wantedState,
                params.toPageable(SORT_COLUMNS, "name", "u.id"));

        return new PageResponse<>(toResponses(page.getContent()),
                page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    // =========================
    // GET USER BY ID
    // =========================
    public UserResponse getUserById(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        return toResponse(user);
    }

    // =========================
    // CREATE USER
    // The account and its profile are saved together or not at all.
    // =========================
    @Transactional
    public UserResponse createUser(UserRequest request) {

        if (request.getEmail() == null || request.getEmail().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Email is required");
        }

        if (request.getPassword() == null || request.getPassword().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Password is required");
        }

        if (request.getPassword().length() < 8) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Password must be at least 8 characters.");
        }

        requireBcryptLength(request.getPassword());

        String email = request.getEmail()
                .trim()
                .toLowerCase();

        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Email already exists");
        }

        String role = normalizeRole(request.getRole());

        User user = new User();

        user.setEmail(email);
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword()));
        user.setRole(role);

        User savedUser = userRepository.save(user);

        if ("STUDENT".equals(role)) {
            createStudentProfile(savedUser, request);
        }
        if ("TEACHER".equals(role)) {
            createTeacherProfile(savedUser, request);
        }
        return toResponse(savedUser);
    }

    // =========================
    // UPDATE USER
    // The role and the profiles change together or not at all.
    // =========================
    @Transactional
    public UserResponse updateUser(
            Long id,
            UserRequest request,
            Authentication authentication) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        String oldEmail = user.getEmail();
        String oldRole = user.getRole();

        String newEmail = request.getEmail() != null
                ? request.getEmail().trim().toLowerCase()
                : "";

        String newRole = normalizeRole(request.getRole());

        // =========================
        // ADMIN ROLE PROTECTION
        // =========================
        if ("ADMIN".equals(oldRole)
                && !"ADMIN".equals(newRole)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Administrator accounts cannot change to another role.");
        }

        // =========================
        // ENROLLED STUDENT PROTECTION
        // =========================
        // Changing the role deletes the student profile, and the
        // enrollments (with their grades) belong to that profile.
        if ("STUDENT".equals(oldRole)
                && !"STUDENT".equals(newRole)) {

            studentRepository.findByUserId(id)
                    .ifPresent(s -> requireNoCoursework(s, "change the role"));
        }

        // =========================
        // EMAIL
        // =========================
        if (newEmail.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Email is required");
        }

        if (!newEmail.equalsIgnoreCase(oldEmail)) {

            if (userRepository.findByEmail(newEmail).isPresent()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Email already exists");
            }

            user.setEmail(newEmail);
        }

        // =========================
        // ROLE
        // =========================
        user.setRole(newRole);

        // =========================
        // PASSWORD
        // =========================
        // Blank password during edit = keep existing password
        if (request.getPassword() != null
                && !request.getPassword().isBlank()) {

            if (request.getPassword().length() < 8) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Password must be at least 8 characters.");
            }

            requireBcryptLength(request.getPassword());

            user.setPasswordHash(
                    passwordEncoder.encode(
                            request.getPassword()));
        }

        User savedUser = userRepository.save(user);

        // =========================
        // STUDENT PROFILE
        // =========================
        Student student = studentRepository
                .findByUserId(savedUser.getId())
                .orElse(null);

        if ("STUDENT".equals(newRole)) {

            if (student == null) {

                createStudentProfile(
                        savedUser,
                        request);

            } else {

                updateStudentProfile(
                        student,
                        request);
            }

        } else if ("STUDENT".equals(oldRole)
                && student != null) {

            studentRepository.delete(student);
        }
        Teacher teacher = teacherRepository
                .findByUserId(savedUser.getId())
                .orElse(null);

        if ("TEACHER".equals(newRole)) {

            if (teacher == null) {
                createTeacherProfile(savedUser, request);
            } else {
                teacher.setEmail(savedUser.getEmail());
                applyTeacherDetails(teacher, request);
                teacherRepository.save(teacher);
            }

        } else if ("TEACHER".equals(oldRole) && teacher != null) {

            teacherRepository.delete(teacher);
        }
        // =========================
        // REFRESH JWT IF CURRENT
        // USER CHANGED EMAIL
        // =========================
        UserResponse response = toResponse(savedUser);

        if (authentication != null
                && authentication.getName()
                        .equalsIgnoreCase(oldEmail)
                && !oldEmail.equalsIgnoreCase(
                        savedUser.getEmail())) {

            response.setToken(
                    jwtService.generateToken(
                            savedUser.getEmail()));
        }

        return response;
    }

    // =========================
    // APPROVE USER
    // For people who made their own account. Refusing one is deleteUser.
    // =========================
    public UserResponse approveUser(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        // Two administrators can press the button at the same time.
        if (!user.isApproved()) {
            user.setApproved(true);
            userRepository.save(user);
            notificationService.accountDecided(user);
            emailService.sendApproved(user.getEmail());
        }

        return toResponse(user);
    }

    // =========================
    // DELETE USER
    // =========================
    @Transactional
    public void deleteUser(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        // =========================
        // ADMIN PROTECTION
        // =========================
        if ("ADMIN".equals(user.getRole())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Administrator accounts cannot be deleted.");
        }

        Student student = studentRepository
                .findByUserId(user.getId())
                .orElse(null);

        if (student != null) {
            requireNoCoursework(student, "delete the student");
            studentRepository.delete(student);
        }

        notificationService.accountDecided(user);
        userRepository.delete(user);
    }

    // =========================
    // ENROLLMENTS, SUBMITTED WORK AND MARKS CHECK
    // =========================
    private void requireNoCoursework(Student student, String action) {

        if (enrollmentRepository.existsByStudentId(student.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This student still has enrollments. Remove them first, then "
                            + action + ".");
        }

        workGuard.requireNoWorkOfStudent(student.getId(), action);
    }

    // BCrypt fails above 72 bytes. A Sinhala or Tamil letter has 3 bytes, so
    // counting the characters is not enough.
    private static void requireBcryptLength(String password) {

        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Password is too long.");
        }
    }

    // =========================
    // CREATE STUDENT PROFILE
    // =========================
    private void createStudentProfile(
            User user,
            UserRequest request) {

        Student student = new Student();

        student.setUser(user);

        student.setFirstName(
                request.getFirstName() != null
                        ? request.getFirstName()
                        : "");

        student.setLastName(
                request.getLastName() != null
                        ? request.getLastName()
                        : "");

        student.setEmail(user.getEmail());

        student.setPhone(request.getPhone());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setAddress(request.getAddress());

        studentRepository.save(student);
    }

    // =========================
    // UPDATE STUDENT PROFILE
    // =========================
    private void updateStudentProfile(
            Student student,
            UserRequest request) {

        if (request.getFirstName() != null) {
            student.setFirstName(request.getFirstName());
        }

        if (request.getLastName() != null) {
            student.setLastName(request.getLastName());
        }

        if (request.getPhone() != null) {
            student.setPhone(request.getPhone());
        }

        if (request.getDateOfBirth() != null) {
            student.setDateOfBirth(request.getDateOfBirth());
        }

        if (request.getAddress() != null) {
            student.setAddress(request.getAddress());
        }

        student.setEmail(student.getUser().getEmail());

        studentRepository.save(student);
    }

    // =========================
    // CREATE TEACHER PROFILE
    // =========================
    private void createTeacherProfile(User user, UserRequest request) {

        Teacher teacher = new Teacher();

        String first = request.getFirstName();
        if (first == null || first.isBlank()) {
            first = user.getEmail().split("@")[0];
        }

        teacher.setUser(user);
        teacher.setFirstName(first);
        teacher.setLastName("");
        teacher.setEmail(user.getEmail());
        applyTeacherDetails(teacher, request);

        teacherRepository.save(teacher);
    }

    // =========================
    // TEACHER DETAILS
    // Values that were not sent are kept.
    // =========================
    private void applyTeacherDetails(Teacher teacher, UserRequest request) {

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            teacher.setFirstName(request.getFirstName().trim());
        }

        if (request.getLastName() != null) {
            teacher.setLastName(request.getLastName().trim());
        }

        if (request.getPhone() != null) {
            teacher.setPhone(blankToNull(request.getPhone()));
        }

        if (request.getJobTitle() != null) {
            teacher.setJobTitle(blankToNull(request.getJobTitle()));
        }

        if (request.getDepartmentId() != null) {
            teacher.setDepartment(request.getDepartmentId()
                    .map(id -> departmentRepository.findById(id)
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.BAD_REQUEST, "Department not found")))
                    .orElse(null));
        }
    }

    private String blankToNull(String value) {
        return value.isBlank() ? null : value.trim();
    }

    // =========================
    // CONVERT USER → RESPONSE
    // =========================
    // The profiles of all these users in one query each, not one by one.
    private List<UserResponse> toResponses(List<User> users) {

        List<Long> ids = users.stream().map(User::getId).toList();
        List<Long> teacherIds = users.stream()
                .filter(u -> "TEACHER".equals(u.getRole())).map(User::getId).toList();

        Map<Long, Student> students = new HashMap<>();
        Map<Long, Teacher> teachers = new HashMap<>();

        if (!ids.isEmpty()) {
            studentRepository.findByUserIdIn(ids)
                    .forEach(s -> students.put(s.getUser().getId(), s));
        }

        if (!teacherIds.isEmpty()) {
            teacherRepository.findByUserIdIn(teacherIds)
                    .forEach(t -> teachers.put(t.getUser().getId(), t));
        }

        return users.stream()
                .map(u -> toResponse(u, students.get(u.getId()), teachers.get(u.getId())))
                .toList();
    }

    private UserResponse toResponse(User user) {
        return toResponse(user,
                studentRepository.findByUserId(user.getId()).orElse(null),
                "TEACHER".equals(user.getRole())
                        ? teacherRepository.findByUserId(user.getId()).orElse(null) : null);
    }

    // The profile that the user does not have is null.
    private static UserResponse toResponse(User user, Student student, Teacher teacher) {

        UserResponse response = new UserResponse();

        response.setId(user.getId());
        response.setEmail(user.getEmail());
        response.setRole(user.getRole());
        response.setCreatedAt(user.getCreatedAt());
        response.setApproved(user.isApproved());
        response.setEmailVerified(user.isEmailVerified());

        if (student != null) {

            response.setStudentId(student.getId());
            response.setFirstName(student.getFirstName());
            response.setLastName(student.getLastName());
            response.setPhone(student.getPhone());
            response.setDateOfBirth(student.getDateOfBirth());
            response.setAddress(student.getAddress());
        }

        if (teacher != null) {
                response.setTeacherId(teacher.getId());
                response.setFirstName(teacher.getFirstName());
                response.setLastName(teacher.getLastName());
                response.setPhone(teacher.getPhone());
                response.setJobTitle(teacher.getJobTitle());
                if (teacher.getDepartment() != null) {
                    response.setDepartmentId(teacher.getDepartment().getId());
                }
        }

        return response;
    }

    // =========================
    // NORMALIZE ROLE
    // =========================
    private String normalizeRole(String role) {

        if (role == null || role.isBlank()) {
            return "STUDENT";
        }

        String normalized = role.trim().toUpperCase();

        if (!normalized.equals("ADMIN")
                && !normalized.equals("TEACHER")
                && !normalized.equals("STUDENT")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Invalid role");
        }

        return normalized;
    }
}