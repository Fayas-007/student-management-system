package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssessmentMarkRepository;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.FinalResultRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.SubmissionRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;
import com.fayas.backend.repository.UserRepository;
import com.fayas.backend.service.JwtService;

/**
 * Exam marks, final results and GPA over real HTTP, against a real PostgreSQL.
 *
 * These tests write data, so they never use DB_URL from .env. They run only
 * when TEST_DB_URL points at an empty database on this computer, and are
 * skipped otherwise.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ResultsIntegrationTests {

    @DynamicPropertySource
    static void testSettings(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("TEST_DB_URL"));
        registry.add("spring.datasource.username",
                () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "postgres"));
        registry.add("spring.datasource.password",
                () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", ""));
        registry.add("spring.mail.username", () -> "");
        registry.add("JWT_SECRET", () -> "test-only-secret-test-only-secret-test-only");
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
    @Autowired AssignmentRepository assignments;
    @Autowired SubmissionRepository submissions;
    @Autowired AssessmentMarkRepository examMarks;
    @Autowired FinalResultRepository results;

    final HttpClient http = HttpClient.newHttpClient();

    String key;
    String teacher;
    String otherTeacher;
    String student;
    String classmate;
    String outsider;
    String admin;
    Teacher teacherProfile;
    Student one;
    Student two;
    Course course;
    CourseOffering offering;
    Enrollment enrollmentOne;

    @BeforeEach
    void createSchool() {

        key = UUID.randomUUID().toString().substring(0, 8);

        teacherProfile = teacher("teacher");
        teacher("other");
        user("admin", "ADMIN");
        student("outsider");
        one = student("student");
        two = student("classmate");

        course = course("MATH", 4);
        offering = offering(course, "Term 1", 2026);
        enrollmentOne = enroll(one, offering);
        enroll(two, offering);

        teacher = token("teacher");
        otherTeacher = token("other");
        student = token("student");
        classmate = token("classmate");
        outsider = token("outsider");
        admin = token("admin");
    }

    @Test
    void theWholeFlow() throws Exception {

        // 40% assignment (past the due date) and 60% exam.
        Assignment essay = assignment("Essay", "40", OffsetDateTime.now().minusDays(1), false);
        handIn(essay, one, "15");
        String exam = createExam("Final exam", 60);

        // Nothing is entered: publishing is refused and says why.
        refused(publish(teacher), 409, "\\\"Final exam\\\" has no marks yet for 2 students");
        assertThat(get("/api/results/mine", student).body())
                .contains("\"gpa\":null", "\"results\":[]", "\"exams\":[]");

        // 15/20*40 + 45/50*60 = 84. The classmate handed in nothing: 0 + 20/50*60 = 24.
        ok(saveMarks(exam, teacher, mark(one, "45"), mark(two, "20")));
        assertThat(get(resultsUrl(), teacher).body())
                .contains("\"problems\":[]", "\"totalPercent\":84.00", "NOT_SUBMITTED");

        // Still a secret until it is published.
        assertThat(get("/api/results/mine", student).body())
                .contains("\"results\":[]").doesNotContain("Final exam");
        assertThat(get("/api/offerings/mine", student).body()).contains("\"grade\":null");

        ok(publish(teacher));
        assertThat(get("/api/results/mine", student).body())
                .contains("\"gpa\":4.00", "\"gpaCredits\":4", "\"totalPercent\":84.00", "\"grade\":\"A\"")
                .doesNotContain("24.00");
        assertThat(get("/api/results/mine", classmate).body())
                .contains("\"gpa\":0.00", "\"totalPercent\":24.00", "\"grade\":\"F\"")
                .doesNotContain("84.00");
        assertThat(get("/api/results/mine", outsider).body()).contains("\"results\":[]");
        assertThat(get("/api/offerings/mine", student).body()).contains("\"grade\":\"A\"");
        assertThat(get("/api/enrollments", student).body()).contains("\"grade\":\"A\"");

        // Another teacher cannot open the enrollment.
        String enrollment = "/api/enrollments/" + enrollmentOne.getId();
        assertThat(get(enrollment, teacher).body()).contains("\"grade\":\"A\"");
        assertThat(get(enrollment, otherTeacher).statusCode()).isEqualTo(403);
        assertThat(get("/api/enrollments?page=0", student).body()).contains("\"grade\":\"A\"");
        assertThat(get("/api/enrollments?page=0&offeringId=" + offering.getId(), teacher).body())
                .contains("\"grade\":\"A\"", "\"grade\":\"F\"");

        // A later correction is a snapshot change only after publishing again,
        // and leaves the other student's result alone.
        var before = results.findByEnrollmentOfferingId(offering.getId()).stream()
                .filter(r -> r.getEnrollment().getStudent().getId().equals(two.getId()))
                .findFirst().orElseThrow().getPublishedAt();
        ok(saveMarks(exam, teacher, mark(one, "40")));
        assertThat(get(resultsUrl(), teacher).body()).contains("\"outOfDate\":true");
        assertThat(get("/api/results/mine", student).body()).contains("84.00");
        ok(publish(admin));
        assertThat(get("/api/results/mine", student).body()).contains("78.00");
        assertThat(results.findByEnrollmentOfferingId(offering.getId()))
                .filteredOn(r -> r.getEnrollment().getStudent().getId().equals(two.getId()))
                .first().satisfies(r -> assertThat(r.getPublishedAt()).isEqualTo(before));

        // Withdrawing hides everything again.
        ok(json("DELETE", resultsUrl(), teacher, ""));
        assertThat(get("/api/results/mine", student).body()).contains("\"results\":[]");
    }

    @Test
    void onlyThisOfferingsTeacherAndAdminsGetIn() throws Exception {

        String exam = createExam("Final exam", 100);
        ok(saveMarks(exam, teacher, mark(one, "45"), mark(two, "20")));
        String examUrl = "/api/assessments/" + exam;
        String list = "/api/assessments?offeringId=" + offering.getId();

        for (String[] call : new String[][] {
                { "GET", list, "" },
                { "POST", "/api/assessments", newExam("x", 1) },
                { "PUT", examUrl, details("x", 1, 50, false) },
                { "DELETE", examUrl, "" },
                { "GET", examUrl + "/marks", "" },
                { "PUT", examUrl + "/marks", "{\"marks\":[]}" },
                { "GET", resultsUrl(), "" },
                { "POST", resultsUrl() + "/publish", "" },
                { "DELETE", resultsUrl(), "" } }) {

            for (String token : new String[] { otherTeacher, student, outsider }) {
                assertThat(json(call[0], call[1], token, call[2]).statusCode())
                        .as("%s %s", call[0], call[1]).isEqualTo(403);
            }
            assertThat(json(call[0], call[1], null, call[2]).statusCode())
                    .as("%s %s", call[0], call[1]).isEqualTo(401);
            assertThat(json(call[0], call[1], "wrong", call[2]).statusCode()).isEqualTo(401);
        }

        assertThat(get("/api/results/mine", null).statusCode()).isEqualTo(401);
        assertThat(get("/api/results/mine", teacher).statusCode()).isEqualTo(403);
        ok(get(list, admin));
        ok(get(resultsUrl(), admin));
        assertThat(get("/api/results/offerings/999999999", admin).statusCode()).isEqualTo(404);
        assertThat(get("/api/assessments/999999999/marks", teacher).statusCode()).isEqualTo(404);
    }

    @Test
    void wrongMarksAreRefusedAndNothingIsSaved() throws Exception {

        String exam = createExam("Quiz", 100);

        refused(saveMarks(exam, teacher, mark(one, "45"), mark(two, "50.01")), 400,
                "classmate Test cannot be more than 50");
        refused(saveMarks(exam, teacher, mark(one, "-1")), 400, "below 0");
        refused(saveMarks(exam, teacher, mark(one, "1.234")), 400, "2 decimals");
        refused(saveMarks(exam, teacher, mark(one, "1"), mark(one, "2")), 400, "twice");
        refused(saveMarks(exam, teacher, mark(students.findAll().stream()
                .filter(s -> s.getEmail().equals(email("outsider"))).findFirst().orElseThrow(), "5")),
                400, "not enrolled");
        refused(saveMarks(exam, teacher, "{\"studentId\":" + one.getId()
                + ",\"marks\":null,\"remarks\":\"Absent\"}"), 400, "Use 0");
        assertThat(examMarks.findByAssessmentId(Long.valueOf(exam))).isEmpty();

        // The maximum cannot drop below given marks, and an exam with marks stays.
        ok(saveMarks(exam, teacher, mark(one, "50")));
        String url = "/api/assessments/" + exam;
        refused(json("PUT", url, teacher, details("Quiz", 100, 49, false)), 409, "more marks");
        refused(json("DELETE", url, teacher, ""), 409, "has marks");
        refused(json("DELETE", "/api/courses/" + course.getId(), admin, ""), 409, "exam marks");

        // Empty marks remove the entry.
        ok(saveMarks(exam, teacher, mark(one, "null")));
        ok(json("DELETE", url, teacher, ""));
        assertThat(get("/api/assessments", teacher).statusCode()).isEqualTo(400);
        assertThat(json("POST", "/api/assessments", teacher, newExam("x", 101)).statusCode())
                .isEqualTo(400);
        assertThat(json("POST", "/api/assessments", teacher,
                "{\"offeringId\":" + offering.getId() + "}").statusCode()).isEqualTo(400);
    }

    @Test
    void publishingWaitsUntilEverythingIsFinished() throws Exception {

        String exam = createExam("Exam", 50);
        ok(saveMarks(exam, teacher, mark(one, "50"), mark(two, "0")));
        refused(publish(teacher), 409, "add up to 50%");

        Assignment open = assignment("Report", "50", OffsetDateTime.now().minusDays(1), true);
        Submission work = handIn(open, one, null);

        // Late work is accepted, so the classmate can still submit.
        var response = publish(teacher);
        refused(response, 409, "\\\"Report\\\" has no marks yet for 1 student.");
        refused(response, 409, "still open, and 1 student can still submit");

        open.setStatus("CLOSED");
        assignments.save(open);
        assertThat(publish(teacher).body()).doesNotContain("still open").contains("no marks yet");

        work.setMarks(new BigDecimal("20"));
        work.setStatus("GRADED");
        submissions.save(work);

        // Practice work without weight does not block or count.
        assignment("Practice", "0", OffsetDateTime.now().plusDays(1), true);
        createExam("Mock exam", 0);
        ok(publish(teacher));
        assertThat(get("/api/results/mine", student).body()).contains("100.00", "A+");
        assertThat(get("/api/results/mine", classmate).body())
                .contains("\"totalPercent\":0.00", "\"grade\":\"F\"");

        // One more weighted item makes the total 110%.
        createExam("Extra", 10);
        refused(publish(teacher), 409, "add up to 110%");
    }

    @Test
    void theTotalIsRoundedOnceAndDecidesTheGrade() throws Exception {

        // Three quizzes of 33.33% and one of 0.01%.
        String[] thirds = new String[3];
        for (int i = 0; i < 3; i++) {
            thirds[i] = createExam(details("Part " + i, "33.33", "3"));
        }
        String last = createExam(details("Last", "0.01", "50"));
        for (String exam : thirds) {
            ok(saveMarks(exam, teacher, mark(one, "1"), mark(two, "2.55")));
        }
        ok(saveMarks(last, teacher, mark(one, "1"), mark(two, "17.75")));
        ok(publish(teacher));

        assertThat(get("/api/results/mine", student).body())
                .contains("\"totalPercent\":33.33", "\"grade\":\"F\"");
        // 2.55/3*99.99 + 17.75/50*0.01 = 84.99505, which is 85.00 and an A+.
        // Rounding every part first would give 84.99 and an A.
        assertThat(get("/api/results/mine", classmate).body())
                .contains("\"totalPercent\":85.00", "\"grade\":\"A+\"");
    }

    @Test
    void acceptedLateWorkCountsInFull() throws Exception {

        Assignment essay = assignment("Essay", "100", OffsetDateTime.now().minusDays(5), true);
        Submission late = handIn(essay, one, "15");
        late.setLate(true);
        submissions.save(late);
        handIn(essay, two, "15");

        ok(publish(teacher));
        for (String token : new String[] { student, classmate }) {
            assertThat(get("/api/results/mine", token).body()).contains("\"totalPercent\":75.00");
        }
    }

    @Test
    void examMarksAreShownOnlyWhenReleased() throws Exception {

        String exam = createExam("Midterm", 30);
        ok(saveMarks(exam, teacher, mark(one, "33.5"), mark(two, "12.25")));
        assertThat(get("/api/results/mine", student).body()).doesNotContain("Midterm");

        ok(json("PUT", "/api/assessments/" + exam, teacher, details("Midterm", 30, 50, true)));
        assertThat(get("/api/results/mine", student).body())
                .contains("Midterm", "\"marks\":33.5").doesNotContain("12.25");
        assertThat(get("/api/results/mine", outsider).body()).doesNotContain("Midterm");
    }

    @Test
    void theBestAttemptOfARetakenCourseCounts() throws Exception {

        // MATH, 4 credits: 90% (4.00) in 2026 and 50% (2.30) in the retake.
        publishExam("90%", "45");
        CourseOffering first = offering;
        offering = offering(course, "Term 2", 2027);
        enroll(one, offering);
        publishExam("50%", "25");
        // ART, 2 credits: 60% (3.00).
        offering = offering(course("ART", 2), "Term 3", 2028);
        enroll(one, offering);
        publishExam("60%", "30");

        // (4*4.00 + 2*3.00) / 6 = 3.67
        String body = get("/api/results/mine", student).body();
        assertThat(body).contains("\"gpa\":3.67", "\"gpaCredits\":6");
        assertThat(find("\"totalPercent\":50.00[^}]*\"countsInGpa\":(\\w+)", body)).isEqualTo("false");
        assertThat(find("\"totalPercent\":90.00[^}]*\"countsInGpa\":(\\w+)", body)).isEqualTo("true");

        // New credits on the course do not change old results.
        course.setCredits(10);
        courses.save(course);
        assertThat(get("/api/results/mine", student).body()).contains("\"gpa\":3.67");
        assertThat(first.getId()).isNotEqualTo(offering.getId());
    }

    @Test
    void aPublishedResultIsProtected() throws Exception {

        publishExam("Exam", "45");
        String url = "/api/enrollments/" + enrollmentOne.getId();
        String same = "{\"studentId\":%d,\"offeringId\":%d,\"grade\":\"%s\"}";

        refused(json("DELETE", url, admin, ""), 409, "Withdraw");
        refused(json("PUT", url, admin, same.formatted(one.getId(), offering.getId(), "C")),
                409, "Withdraw");
        ok(json("PUT", url, admin, same.formatted(one.getId(), offering.getId(), "A+")));

        CourseOffering other = offering(course("BIO", 3), "Term 9", 2029);
        refused(json("PUT", url, admin, same.formatted(one.getId(), other.getId(), "A+")),
                409, "Withdraw");
        refused(json("PUT", "/api/offerings/" + offering.getId(), admin,
                "{\"courseId\":%d,\"termId\":%d}".formatted(
                        other.getCourse().getId(), offering.getTerm().getId())),
                409, "cannot change");

        ok(json("DELETE", resultsUrl(), admin, ""));
        ok(json("DELETE", url, admin, ""));
    }

    @Test
    void publishingTwiceAtOnceKeepsOneResult() throws Exception {

        String exam = createExam("Exam", 100);
        ok(saveMarks(exam, teacher, mark(one, "45"), mark(two, "20")));

        var calls = java.util.stream.IntStream.range(0, 6)
                .mapToObj(i -> http.sendAsync(
                        request(resultsUrl() + "/publish", teacher)
                                .POST(HttpRequest.BodyPublishers.noBody()).build(),
                        HttpResponse.BodyHandlers.ofString()))
                .toList();

        for (var call : calls) {
            ok(call.get());
        }
        assertThat(results.findByEnrollmentOfferingId(offering.getId())).hasSize(2);
    }

    // =========================
    // RESULT HELPERS
    // =========================

    // One exam that decides the whole result. Everyone gets the same marks.
    private void publishExam(String title, String marks) throws Exception {
        String exam = createExam(title, 100);
        String[] entries = enrollments.findByOfferingId(offering.getId()).stream()
                .map(e -> mark(e.getStudent(), marks))
                .toArray(String[]::new);
        ok(saveMarks(exam, teacher, entries));
        ok(publish(teacher));
    }

    private String resultsUrl() {
        return "/api/results/offerings/" + offering.getId();
    }

    private HttpResponse<String> publish(String token) throws Exception {
        return json("POST", resultsUrl() + "/publish", token, "");
    }

    private String createExam(String title, int weight) throws Exception {
        return createExam(details(title, weight, 50, false));
    }

    private String createExam(String details) throws Exception {
        var response = json("POST", "/api/assessments", teacher,
                "{\"offeringId\":" + offering.getId() + ",\"details\":" + details + "}");
        ok(response);
        return find("^\\{\"id\":(\\d+)", response.body());
    }

    private String newExam(String title, int weight) {
        return "{\"offeringId\":" + offering.getId() + ",\"details\":"
                + details(title, weight, 50, false) + "}";
    }

    private static String details(String title, String weight, String max) {
        return """
                {"title":"%s","kind":"QUIZ","maxMarks":%s,"weightPercent":%s,"published":false}
                """.formatted(title, max, weight);
    }

    private static String details(String title, int weight, int max, boolean published) {
        return """
                {"title":"%s","kind":"EXAM","maxMarks":%d,"weightPercent":%d,
                 "heldOn":"2026-05-01","published":%s}
                """.formatted(title, max, weight, published);
    }

    private HttpResponse<String> saveMarks(String exam, String token, String... entries)
            throws Exception {
        return json("PUT", "/api/assessments/" + exam + "/marks", token,
                "{\"marks\":[" + String.join(",", entries) + "]}");
    }

    private static String mark(Student student, String marks) {
        return "{\"studentId\":" + student.getId() + ",\"marks\":" + marks + "}";
    }

    // =========================
    // HTTP HELPERS
    // =========================

    private HttpResponse<String> get(String path, String token) throws Exception {
        return send(request(path, token).GET());
    }

    private HttpResponse<String> json(
            String method, String path, String token, String body) throws Exception {

        return send(request(path, token)
                .header("Content-Type", "application/json")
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

    private static void ok(HttpResponse<String> response) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
    }

    private static void refused(HttpResponse<String> response, int status, String message) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(status);
        assertThat(response.body()).contains(message);
    }

    private static String find(String regex, String text) {
        Matcher matcher = Pattern.compile(regex).matcher(text);
        assertThat(matcher.find()).as("%s in %s", regex, text).isTrue();
        return matcher.group(1);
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

    private Enrollment enroll(Student student, CourseOffering offering) {
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(offering.getCourse());
        enrollment.setOffering(offering);
        return enrollments.save(enrollment);
    }

    private CourseOffering offering(Course course, String termName, int year) {
        Term term = new Term();
        term.setName(termName + " " + key);
        term.setStartDate(LocalDate.of(year, 1, 1));
        term.setEndDate(LocalDate.of(year, 6, 30));

        CourseOffering offering = new CourseOffering();
        offering.setCourse(course);
        offering.setTerm(terms.save(term));
        offering.setTeacher(teacherProfile);
        return offerings.save(offering);
    }

    private Course course(String code, int credits) {
        Course course = new Course();
        course.setCode(code + "-" + key);
        course.setName("Subject " + code);
        course.setCredits(credits);
        return courses.save(course);
    }

    private Assignment assignment(String title, String weight, OffsetDateTime due, boolean late) {
        Assignment a = new Assignment();
        a.setOffering(offering);
        a.setTitle(title);
        a.setDueAt(due);
        a.setMaxMarks(new BigDecimal("20"));
        a.setWeightPercent(new BigDecimal(weight));
        a.setAllowLate(late);
        a.setStatus("PUBLISHED");
        return assignments.save(a);
    }

    private Submission handIn(Assignment assignment, Student student, String marks) {
        Submission s = new Submission();
        s.setAssignment(assignment);
        s.setStudent(student);
        s.setTextAnswer("answer");
        s.setSubmittedAt(OffsetDateTime.now().minusDays(3));
        s.setStatus(marks == null ? "SUBMITTED" : "GRADED");
        s.setMarks(marks == null ? null : new BigDecimal(marks));
        return submissions.save(s);
    }
}
