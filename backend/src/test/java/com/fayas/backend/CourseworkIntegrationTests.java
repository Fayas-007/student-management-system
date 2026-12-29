package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;
import com.fayas.backend.repository.UserRepository;
import com.fayas.backend.service.JwtService;

/**
 * Files, submissions and marks over real HTTP, against a real PostgreSQL.
 *
 * These tests write data, so they never use DB_URL from .env. They run only
 * when TEST_DB_URL points at an empty database on this computer, and are
 * skipped otherwise. Uploads go to a temporary folder.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class CourseworkIntegrationTests {

    @TempDir
    static Path storage;

    @DynamicPropertySource
    static void testSettings(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("TEST_DB_URL"));
        registry.add("spring.datasource.username",
                () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "postgres"));
        registry.add("spring.datasource.password",
                () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", ""));
        registry.add("spring.mail.username", () -> "");
        registry.add("JWT_SECRET", () -> "test-only-secret-test-only-secret-test-only");
        registry.add("app.storage.path", () -> storage.toString());
    }

    @Value("${local.server.port}") int port;

    @Autowired JwtService jwt;
    @Autowired UserRepository users;
    @Autowired TeacherRepository teachers;
    @Autowired StudentRepository students;
    @Autowired CourseRepository courses;
    @Autowired TermRepository terms;
    @Autowired CourseOfferingRepository offerings;
    @Autowired EnrollmentRepository enrollments;

    final HttpClient http = HttpClient.newHttpClient();

    String key;
    String teacher;
    String otherTeacher;
    String student;
    String classmate;
    String outsider;
    String admin;
    CourseOffering offering;

    @BeforeEach
    void createSchool() {

        key = UUID.randomUUID().toString().substring(0, 8);

        Course course = new Course();
        course.setCode("C-" + key);
        course.setName("Subject " + key);

        Term term = new Term();
        term.setName("Term " + key);
        term.setStartDate(LocalDate.of(2026, 1, 1));
        term.setEndDate(LocalDate.of(2026, 6, 30));

        offering = new CourseOffering();
        offering.setCourse(courses.save(course));
        offering.setTerm(terms.save(term));
        offering.setTeacher(teacher("teacher"));
        offering = offerings.save(offering);
        teacher("other");

        enroll(student("student"));
        enroll(student("classmate"));
        student("outsider");
        user("admin", "ADMIN");

        teacher = token("teacher");
        otherTeacher = token("other");
        student = token("student");
        classmate = token("classmate");
        outsider = token("outsider");
        admin = token("admin");
    }

    @Test
    void theWholeFlow() throws Exception {

        // The teacher makes a draft, attaches a file and publishes.
        String path = "/api/assignments/" + createAssignment("DRAFT");
        var attached = upload("POST", path + "/files", teacher, "file", "brief é.pdf", "the brief");
        assertThat(attached.statusCode()).isEqualTo(200);
        String brief = "/api/files/" + fileId(attached.body());

        assertThat(get(path, student).statusCode()).isEqualTo(404);
        assertThat(get(brief, student).statusCode()).isEqualTo(404);
        assertThat(json("PUT", path, teacher, assignment("PUBLISHED")).statusCode()).isEqualTo(200);

        // Only people of this offering can download the brief.
        var download = get(brief, student);
        assertThat(download.statusCode()).isEqualTo(200);
        assertThat(download.body()).isEqualTo("the brief");
        assertThat(download.headers().firstValue("Content-Type")).contains("application/pdf");
        assertThat(download.headers().firstValue("Content-Disposition").orElseThrow())
                .startsWith("attachment");
        assertThat(get(brief, outsider).statusCode()).isEqualTo(403);
        assertThat(get(brief, otherTeacher).statusCode()).isEqualTo(403);
        assertThat(get(brief, null).statusCode()).isEqualTo(401);

        // The student hands in a file without text.
        var handedIn = upload("PUT", path + "/submission", student, "files", "work.txt", "my work");
        assertThat(handedIn.statusCode()).isEqualTo(200);
        String mine = handedIn.body().substring(handedIn.body().indexOf("\"mySubmission\""));
        String work = "/api/files/" + fileId(mine);

        assertThat(get(work, student).body()).isEqualTo("my work");
        assertThat(get(work, teacher).body()).isEqualTo("my work");
        assertThat(get(work, admin).body()).isEqualTo("my work");
        assertThat(get(work, classmate).statusCode()).isEqualTo(403);
        assertThat(get(work, outsider).statusCode()).isEqualTo(403);
        assertThat(get(work, otherTeacher).statusCode()).isEqualTo(403);

        // Marking.
        String grade = "/api/submissions/" + find("\"mySubmission\":\\{\"id\":(\\d+)", mine) + "/grade";
        String seen = find("\"submittedAt\":\"([^\"]+)\"",
                get(path + "/submissions", teacher).body());

        assertThat(json("PUT", grade, teacher, marks("21", seen)).statusCode()).isEqualTo(400);
        assertThat(json("PUT", grade, teacher, marks("-1", seen)).statusCode()).isEqualTo(400);
        assertThat(json("PUT", grade, otherTeacher, marks("9", seen)).statusCode()).isEqualTo(403);
        assertThat(json("PUT", grade, student, marks("9", seen)).statusCode()).isEqualTo(403);
        assertThat(json("PUT", grade, teacher, marks("9.5", seen)).statusCode()).isEqualTo(200);

        assertThat(get(path, student).body()).contains("\"marks\":9.5", "\"feedback\":\"Well done\"");
        assertThat(get(path, classmate).body()).contains("\"mySubmission\":null");
        assertThat(upload("PUT", path + "/submission", student, "files", "b.txt", "x").statusCode())
                .isEqualTo(409);

        // A course with handed-in work is not deleted.
        assertThat(json("DELETE", "/api/courses/" + offering.getCourse().getId(), admin, "")
                .statusCode()).isEqualTo(409);
    }

    @Test
    void replacedAndRefusedFilesLeaveNothingBehind() throws Exception {

        String path = "/api/assignments/" + createAssignment("PUBLISHED") + "/submission";
        long before = filesOnDisk();

        var first = upload("PUT", path, student, "files", "old.txt", "old");
        String old = "/api/files/" + fileId(first.body());
        assertThat(filesOnDisk()).isEqualTo(before + 1);

        // A page that pretends to be a document is refused, and the old work stays.
        var refused = upload("PUT", path, student, "files", "page.html", "<script>");
        assertThat(refused.statusCode()).isEqualTo(400);
        assertThat(refused.body()).contains("not allowed");
        assertThat(get(old, student).body()).isEqualTo("old");

        // Submitting again without keepFileIds replaces the file.
        assertThat(upload("PUT", path, student, "files", "new.txt", "new").statusCode())
                .isEqualTo(200);
        assertThat(get(old, student).statusCode()).isEqualTo(404);
        assertThat(filesOnDisk()).isEqualTo(before + 1);
    }

    @Test
    void tooLargeUploadIs413WithAMessage() throws Exception {

        String path = "/api/assignments/" + createAssignment("PUBLISHED") + "/submission";

        var response = upload("PUT", path, student, "files", "big.txt",
                "x".repeat(10 * 1024 * 1024 + 1));

        assertThat(response.statusCode()).isEqualTo(413);
        assertThat(response.body()).contains("10 MB");
    }

    @Test
    void deletingAnAssignmentDeletesItsFiles() throws Exception {

        String path = "/api/assignments/" + createAssignment("DRAFT");
        long before = filesOnDisk();
        upload("POST", path + "/files", teacher, "file", "a.txt", "a");
        var second = upload("POST", path + "/files", teacher, "file", "b.txt", "b");
        assertThat(filesOnDisk()).isEqualTo(before + 2);

        String fileUrl = path + "/files/" + fileId(second.body());
        assertThat(json("DELETE", fileUrl, otherTeacher, "").statusCode()).isEqualTo(403);
        assertThat(json("DELETE", fileUrl, teacher, "").statusCode()).isEqualTo(200);
        assertThat(filesOnDisk()).isEqualTo(before + 1);

        assertThat(json("DELETE", path, teacher, "").statusCode()).isEqualTo(200);
        assertThat(filesOnDisk()).isEqualTo(before);
    }

    // =========================
    // HTTP HELPERS
    // =========================

    private String createAssignment(String status) throws Exception {
        var response = json("POST", "/api/assignments", teacher, assignment(status));
        assertThat(response.statusCode()).isEqualTo(200);
        return find("^\\{\"id\":(\\d+)", response.body());
    }

    private String assignment(String status) {
        return """
                {"offeringId":%d,"title":"Essay","dueAt":"%s","maxMarks":20,
                 "weightPercent":10,"allowLate":false,"status":"%s"}
                """.formatted(offering.getId(), OffsetDateTime.now().plusDays(1), status);
    }

    private static String marks(String marks, String submittedAt) {
        return "{\"marks\":" + marks + ",\"feedback\":\"Well done\",\"submittedAt\":\""
                + submittedAt + "\"}";
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        return send(request(path, token).GET());
    }

    private HttpResponse<String> json(
            String method, String path, String token, String body) throws Exception {

        return send(request(path, token)
                .header("Content-Type", "application/json")
                .method(method, HttpRequest.BodyPublishers.ofString(body)));
    }

    private HttpResponse<String> upload(
            String method, String path, String token,
            String field, String fileName, String content) throws Exception {

        String body = "--sep\r\nContent-Disposition: form-data; name=\"" + field
                + "\"; filename=\"" + fileName + "\"\r\nContent-Type: text/html\r\n\r\n"
                + content + "\r\n--sep--\r\n";

        return send(request(path, token)
                .header("Content-Type", "multipart/form-data; boundary=sep")
                .method(method, HttpRequest.BodyPublishers.ofString(body)));
    }

    private HttpRequest.Builder request(String path, String token) {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
        return token == null ? builder : builder.header("Authorization", "Bearer " + token);
    }

    private HttpResponse<String> send(HttpRequest.Builder request) throws Exception {
        return http.send(request.build(),
                HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    }

    private static String fileId(String json) {
        return find("\"files\":\\[(?:.*\\{)?\\{?\"id\":(\\d+),\"name\"[^\\[]*\\]", json);
    }

    private static String find(String regex, String text) {
        Matcher matcher = Pattern.compile(regex).matcher(text);
        assertThat(matcher.find()).as("%s in %s", regex, text).isTrue();
        return matcher.group(1);
    }

    private static long filesOnDisk() throws IOException {
        try (Stream<Path> files = Files.list(storage)) {
            return files.count();
        }
    }

    // =========================
    // DATA HELPERS
    // =========================

    private String email(String name) {
        return name + "-" + key + "@test.local";
    }

    private String token(String name) {
        return jwt.generateToken(email(name));
    }

    private User user(String name, String role) {
        User user = new User();
        user.setEmail(email(name));
        user.setPasswordHash("not-a-real-hash");
        user.setRole(role);
        user.setEmailVerified(true);
        return users.save(user);
    }

    private Teacher teacher(String name) {
        Teacher teacher = new Teacher();
        teacher.setUser(user(name, "TEACHER"));
        teacher.setFirstName(name);
        teacher.setLastName("Test");
        teacher.setEmail(email(name));
        return teachers.save(teacher);
    }

    private Student student(String name) {
        Student student = new Student();
        student.setUser(user(name, "STUDENT"));
        student.setFirstName(name);
        student.setLastName("Test");
        student.setEmail(email(name));
        return students.save(student);
    }

    private void enroll(Student student) {
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(offering.getCourse());
        enrollment.setOffering(offering);
        enrollments.save(enrollment);
    }
}
