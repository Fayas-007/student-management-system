package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Department;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;
import com.fayas.backend.repository.UserRepository;
import com.fayas.backend.service.JwtService;

/**
 * Role changes and deletions over real HTTP, against a real PostgreSQL.
 *
 * These tests write data, so they never use DB_URL from .env. They run only
 * when TEST_DB_URL points at an empty database on this computer, and are
 * skipped otherwise. TEST_DB_USERNAME and TEST_DB_PASSWORD are optional.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class UserRoleAndDeletionIntegrationTests {

    @DynamicPropertySource
    static void testDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("TEST_DB_URL"));
        registry.add("spring.datasource.username",
                () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "postgres"));
        registry.add("spring.datasource.password",
                () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", ""));
        registry.add("spring.mail.username", () -> "");
        registry.add("JWT_SECRET", () -> "test-only-secret-test-only-secret-test-only");
    }

    @Value("${local.server.port}")
    private int port;

    @Autowired
    private JwtService jwtService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private StudentRepository studentRepository;
    @Autowired
    private TeacherRepository teacherRepository;
    @Autowired
    private EnrollmentRepository enrollmentRepository;
    @Autowired
    private DepartmentRepository departmentRepository;
    @Autowired
    private CourseRepository courseRepository;
    @Autowired
    private TermRepository termRepository;
    @Autowired
    private CourseOfferingRepository offeringRepository;

    private final HttpClient http = HttpClient.newHttpClient();

    private String key;
    private String adminToken;
    private User user;
    private Student student;

    @BeforeEach
    void createAdminAndStudent() {

        key = UUID.randomUUID().toString().substring(0, 8);

        User admin = saveUser("admin-" + key + "@test.local", "ADMIN");
        adminToken = jwtService.generateToken(admin.getEmail());

        user = saveUser("student-" + key + "@test.local", "STUDENT");

        student = new Student();
        student.setUser(user);
        student.setFirstName("Test");
        student.setLastName("Student");
        student.setEmail(user.getEmail());
        student = studentRepository.save(student);
    }

    // =========================
    // ROLE CHANGE
    // =========================

    @Test
    void enrolledStudentCannotBecomeTeacherAndNothingChanges() throws Exception {

        enroll();

        HttpResponse<String> response = changeToTeacher("changed-" + key + "@test.local", "Test");

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(response.body()).contains(
                "This student still has enrollments. Remove them first, then change the role.");
        assertStudentUnchanged();
        assertThat(enrollmentRepository.existsByStudentId(student.getId())).isTrue();
    }

    @Test
    void studentWithoutEnrollmentsBecomesTeacherWithProfile() throws Exception {

        HttpResponse<String> response = changeToTeacher(user.getEmail(), "Test");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(userRepository.findById(user.getId()).orElseThrow().getRole())
                .isEqualTo("TEACHER");
        assertThat(teacherRepository.findByUserId(user.getId())).isPresent();
        assertThat(studentRepository.findByUserId(user.getId())).isEmpty();
    }

    @Test
    void roleChangeRollsBackWhenTheTeacherProfileCannotBeSaved() throws Exception {

        // The department does not exist, so the teacher profile fails after the
        // role was set and the student profile was deleted.
        HttpResponse<String> response = send("PUT", "/api/users/" + user.getId(), """
                {"email":"%s","role":"TEACHER","firstName":"Test","departmentId":999999999}
                """.formatted(user.getEmail()));

        assertThat(response.statusCode()).isEqualTo(400);
        assertStudentUnchanged();
    }

    // =========================
    // DELETE
    // =========================

    @Test
    void deletingAnEnrolledStudentAccountExplainsWhyAndKeepsEverything() throws Exception {

        enroll();

        HttpResponse<String> response = send("DELETE", "/api/users/" + user.getId(), null);

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(response.body()).contains(
                "This student still has enrollments. Remove them first, then delete the student.");
        assertStudentUnchanged();
        assertThat(enrollmentRepository.existsByStudentId(student.getId())).isTrue();
    }

    @Test
    void deletingAStudentAccountWithoutEnrollmentsRemovesAccountAndProfile() throws Exception {

        HttpResponse<String> response = send("DELETE", "/api/users/" + user.getId(), null);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(userRepository.findById(user.getId())).isEmpty();
        assertThat(studentRepository.findById(student.getId())).isEmpty();
    }

    @Test
    void deletingAnEnrolledStudentProfileExplainsWhy() throws Exception {

        enroll();

        HttpResponse<String> response = send("DELETE", "/api/students/" + student.getId(), null);

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(response.body()).contains(
                "This student still has enrollments. Remove them first, then delete the student.");
        assertStudentUnchanged();
    }

    @Test
    void deletingSomethingStillInUseSaysSo() throws Exception {

        Enrollment enrollment = enroll();
        Long departmentId = enrollment.getCourse().getDepartment().getId();

        HttpResponse<String> response = send("DELETE", "/api/departments/" + departmentId, null);

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(response.body()).contains("linked to other records");
        assertThat(departmentRepository.findById(departmentId)).isPresent();
    }

    // =========================
    // CREATE
    // =========================

    @Test
    void createUserRollsBackWhenTheProfileCannotBeSaved() throws Exception {

        String email = "new-" + key + "@test.local";

        HttpResponse<String> response = send("POST", "/api/users", """
                {"email":"%s","password":"password123","role":"TEACHER","firstName":"Test",
                 "departmentId":999999999}
                """.formatted(email));

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(userRepository.findByEmail(email)).isEmpty();
    }

    // =========================
    // HELPERS
    // =========================

    private void assertStudentUnchanged() {

        User current = userRepository.findById(user.getId()).orElseThrow();

        assertThat(current.getRole()).isEqualTo("STUDENT");
        assertThat(current.getEmail()).isEqualTo(user.getEmail());
        assertThat(studentRepository.findByUserId(user.getId())).isPresent();
        assertThat(teacherRepository.findByUserId(user.getId())).isEmpty();
    }

    private HttpResponse<String> changeToTeacher(String email, String firstName) throws Exception {

        return send("PUT", "/api/users/" + user.getId(), """
                {"email":"%s","role":"TEACHER","firstName":"%s","lastName":"Student"}
                """.formatted(email, firstName));
    }

    private HttpResponse<String> send(String method, String path, String json) throws Exception {

        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Authorization", "Bearer " + adminToken)
                .header("Content-Type", "application/json")
                .method(method, json == null
                        ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.ofString(json))
                .build();

        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private User saveUser(String email, String role) {

        User u = new User();
        u.setEmail(email);
        u.setPasswordHash("not-a-real-hash");
        u.setRole(role);
        u.setEmailVerified(true);
        return userRepository.save(u);
    }

    private Enrollment enroll() {

        Department department = new Department();
        department.setName("Department " + key);
        department = departmentRepository.save(department);

        Course course = new Course();
        course.setCode("C-" + key);
        course.setName("Subject " + key);
        course.setCredits(3);
        course.setDepartment(department);
        course = courseRepository.save(course);

        Term term = new Term();
        term.setName("Term " + key);
        term.setStartDate(LocalDate.of(2026, 1, 1));
        term.setEndDate(LocalDate.of(2026, 6, 30));
        term = termRepository.save(term);

        CourseOffering offering = new CourseOffering();
        offering.setCourse(course);
        offering.setTerm(term);
        offering = offeringRepository.save(offering);

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setOffering(offering);
        return enrollmentRepository.save(enrollment);
    }
}
