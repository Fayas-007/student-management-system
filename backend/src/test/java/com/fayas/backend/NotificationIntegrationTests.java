package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.StudentProgram;
import com.fayas.backend.repository.StudentProgramRepository;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Department;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.SubmissionRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;
import com.fayas.backend.service.NotificationService;

/**
 * Announcements, notifications and the due soon job over real HTTP, against a
 * real PostgreSQL. Skipped unless TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class NotificationIntegrationTests extends HttpTestSupport {

    @Autowired
    private StudentProgramRepository studentPrograms;
    @Autowired NotificationService notificationService;
    @Autowired TeacherRepository teachers;
    @Autowired CourseRepository courses;
    @Autowired TermRepository terms;
    @Autowired DepartmentRepository departments;
    @Autowired BatchRepository batches;
    @Autowired CourseOfferingRepository offerings;
    @Autowired EnrollmentRepository enrollments;
    @Autowired AssignmentRepository assignments;
    @Autowired SubmissionRepository submissions;

    String key;
    String teacher;
    String otherTeacher;
    String student;
    String classmate;
    String outsider;
    String admin;
    Batch batch;
    CourseOffering offering;

    // student and classmate take the offering. Only the student is in its batch.
    @BeforeEach
    void createSchool() {

        key = UUID.randomUUID().toString().substring(0, 8);

        Department department = new Department();
        department.setName("Department " + key);

        batch = new Batch();
        batch.setDepartment(departments.save(department));
        batch.setName(key);
        batch = batches.save(batch);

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
        offering.setBatch(batch);
        offering = offerings.save(offering);
        teacher("other");

        Student inBatch = student("student");
        StudentProgram studies = new StudentProgram();
        studies.setStudent(inBatch);
        studies.setBatch(batch);
        studentPrograms.save(studies);
        enroll(inBatch);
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

    // =========================
    // ASSIGNMENTS AND MARKS
    // =========================

    @Test
    void publishingTellsEachEnrolledStudentOnce() throws Exception {

        String id = createAssignment("DRAFT", 5);
        assertThat(unread(student)).isZero();

        String path = "/api/assignments/" + id;
        ok(json("PUT", path, teacher, assignment("PUBLISHED", 5)));

        assertThat(list(student)).contains("ASSIGNMENT_POSTED", "New assignment: Essay",
                "C-" + key, "\"link\":\"/dashboard/assignments/" + id + "\"", "\"read\":false");
        assertThat(unread(student)).isEqualTo(1);
        assertThat(unread(classmate)).isEqualTo(1);
        assertThat(unread(outsider)).isZero();
        assertThat(unread(teacher)).isZero();

        // 18:30 UTC is midnight in Colombo.
        LocalDate day = LocalDate.now().plusYears(1);
        ok(json("PUT", path, teacher, assignment("PUBLISHED", 5)
                .replaceAll("\"dueAt\":\"[^\"]+\"", "\"dueAt\":\"" + day + "T18:29:00Z\"")));
        assertThat(list(student)).contains("due "
                + DateTimeFormatter.ofPattern("EEE d MMM", Locale.ENGLISH).format(day) + ", 11:59 pm");

        // Closing and opening again is not a new assignment.
        ok(json("PUT", path, teacher, assignment("CLOSED", 5)));
        ok(json("PUT", path, teacher, assignment("PUBLISHED", 5)));
        assertThat(unread(student)).isEqualTo(1);

        // Back to draft: students must not learn that it exists.
        ok(json("PUT", path, teacher, assignment("DRAFT", 5)));
        assertThat(list(student)).doesNotContain("Essay");
        ok(json("PUT", path, teacher, assignment("PUBLISHED", 5)));
        assertThat(unread(student)).isEqualTo(1);

        // Deleting leaves no dead link.
        ok(json("DELETE", path, teacher, ""));
        assertThat(unread(student)).isZero();
    }

    @Test
    void markingTellsOnlyThatStudent() throws Exception {

        String id = createAssignment("PUBLISHED", 5);
        String path = "/api/assignments/" + id;
        String grade = "/api/submissions/" + handIn(id, "student") + "/grade";
        String seen = find("\"submittedAt\":\"([^\"]+)\"", get(path + "/submissions", teacher).body());

        assertThat(json("PUT", grade, teacher, marks("21", seen)).statusCode()).isEqualTo(400);
        assertThat(list(student)).doesNotContain("GRADED");

        ok(json("PUT", grade, teacher, marks("9.50", seen)));
        assertThat(list(student)).contains("GRADED", "Marked: Essay", "You got 9.5 out of 20");
        assertThat(list(classmate)).doesNotContain("GRADED");
        assertThat(unread(student)).isEqualTo(2);

        // The same marks again are not news, other marks are.
        ok(json("PUT", grade, teacher, marks("9.5", seen)));
        assertThat(unread(student)).isEqualTo(2);
        ok(json("PUT", grade, teacher, marks("12", seen)));
        assertThat(list(student)).contains("Marks updated: Essay", "You got 12 out of 20");
        assertThat(unread(student)).isEqualTo(3);
    }

    @Test
    void publishedResultTellsTheStudent() throws Exception {

        String id = find("^\\{\"id\":(\\d+)", ok(json("POST", "/api/assignments", teacher,
                assignment("PUBLISHED", 5).replace(":10,", ":100,"))));
        String mine = "/api/submissions/" + handIn(id, "student") + "/grade";
        String other = "/api/submissions/" + handIn(id, "classmate") + "/grade";
        String work = get("/api/assignments/" + id + "/submissions", teacher).body();
        Matcher seen = Pattern.compile("\"submittedAt\":\"([^\"]+)\"").matcher(work);
        assertThat(seen.find()).isTrue();
        String first = seen.group(1);
        assertThat(seen.find()).isTrue();
        String second = seen.group(1);

        // Sorted by name: classmate, student.
        ok(json("PUT", other, teacher, marks("10", first)));
        ok(json("PUT", mine, teacher, marks("15", second)));

        String publish = "/api/results/offerings/" + offering.getId() + "/publish";
        assertThat(json("POST", publish, otherTeacher, "").statusCode()).isEqualTo(403);
        assertThat(list(student)).doesNotContain("RESULT_PUBLISHED");

        ok(json("POST", publish, teacher, ""));
        assertThat(list(student)).contains(
                "Result published: C-" + key, "\"link\":\"/dashboard/results\"");
        assertThat(count("RESULT_PUBLISHED", list(classmate))).isEqualTo(1);
        assertThat(unread(outsider)).isZero();

        // Publishing again tells only the student whose result changed.
        ok(json("PUT", mine, teacher, marks("18", second)));
        ok(json("POST", publish, teacher, ""));
        assertThat(count("RESULT_PUBLISHED", list(student))).isEqualTo(2);
        assertThat(count("RESULT_PUBLISHED", list(classmate))).isEqualTo(1);
    }

    // =========================
    // DUE SOON
    // =========================

    @Test
    void dueSoonRemindsOnceAndOnlyWhoHasNotSubmitted() throws Exception {

        String id = createAssignment("PUBLISHED", 1);
        String soon = "/api/assignments/" + id;
        createAssignment("PUBLISHED", 5);
        createAssignment("DRAFT", 1);
        handIn(id, "classmate");

        notificationService.sendDueSoon();
        notificationService.sendDueSoon();

        assertThat(count("DUE_SOON", list(student))).isEqualTo(1);
        assertThat(list(student)).contains("Due soon: Essay");
        assertThat(count("DUE_SOON", list(classmate))).isZero();
        assertThat(count("DUE_SOON", list(outsider))).isZero();

        // A new due date takes the old reminder away, and gets its own reminder.
        ok(json("PUT", soon, teacher, assignment("PUBLISHED", 6)));
        assertThat(count("DUE_SOON", list(student))).isZero();
        ok(json("PUT", soon, teacher, assignment("PUBLISHED", 1)));
        notificationService.sendDueSoon();
        assertThat(count("DUE_SOON", list(student))).isEqualTo(1);

        // Closed: no reminder.
        String closed = "/api/assignments/" + createAssignment("PUBLISHED", 1);
        ok(json("PUT", closed, teacher, assignment("CLOSED", 1)));
        notificationService.sendDueSoon();
        assertThat(count("DUE_SOON", list(student))).isEqualTo(1);
    }

    // =========================
    // ANNOUNCEMENTS
    // =========================

    @Test
    void anOfferingAnnouncementReachesOnlyThatOffering() throws Exception {

        String path = "/api/announcements/" + post(teacher, "offeringId", offering.getId());

        for (String reader : new String[] { student, classmate, teacher, admin }) {
            assertThat(get(path, reader).statusCode()).isEqualTo(200);
            assertThat(get("/api/announcements", reader).body()).contains("Hello " + key);
        }
        for (String stranger : new String[] { outsider, otherTeacher }) {
            assertThat(get(path, stranger).statusCode()).isEqualTo(403);
            assertThat(get("/api/announcements", stranger).body()).doesNotContain("Hello " + key);
        }

        assertThat(list(student)).contains("ANNOUNCEMENT", "Hello " + key);
        assertThat(unread(classmate)).isEqualTo(1);
        assertThat(unread(outsider)).isZero();
        assertThat(unread(teacher)).as("the author").isZero();
        assertThat(get(path, student).body()).contains(
                "\"authorName\":\"teacher Test\"", "\"canEdit\":false");
        assertThat(get(path, teacher).body()).contains("\"canEdit\":true");
    }

    @Test
    void aBatchAnnouncementReachesOnlyThatBatch() throws Exception {

        String path = "/api/announcements/" + post(admin, "batchId", batch.getId());

        assertThat(get(path, student).statusCode()).isEqualTo(200);
        assertThat(get(path, teacher).statusCode()).isEqualTo(200);
        assertThat(get(path, classmate).statusCode()).isEqualTo(403);
        assertThat(get(path, otherTeacher).statusCode()).isEqualTo(403);

        assertThat(unread(student)).isEqualTo(1);
        assertThat(unread(teacher)).isEqualTo(1);
        assertThat(unread(classmate)).isZero();
        assertThat(get(path, student).body()).contains("\"authorName\":\"Administration\"");

        post(teacher, "batchId", batch.getId());
        assertThat(unread(student)).isEqualTo(2);
    }

    @Test
    void anAnnouncementForEveryoneReachesEveryone() throws Exception {

        String path = "/api/announcements/" + post(admin, "offeringId", null);

        for (String reader : new String[] { student, outsider, teacher, otherTeacher }) {
            assertThat(get(path, reader).statusCode()).isEqualTo(200);
            assertThat(unread(reader)).isEqualTo(1);
        }
        assertThat(unread(admin)).isZero();
        ok(json("DELETE", path, admin, ""));
    }

    @Test
    void whoMayPostEditAndDelete() throws Exception {

        String all = "/api/announcements";
        String toOffering = announcement("offeringId", offering.getId());
        String toBatch = announcement("batchId", batch.getId());
        String toEveryone = announcement("offeringId", null);

        assertThat(json("POST", all, student, toOffering).statusCode()).isEqualTo(403);
        assertThat(json("POST", all, otherTeacher, toOffering).statusCode()).isEqualTo(403);
        assertThat(json("POST", all, otherTeacher, toBatch).statusCode()).isEqualTo(403);
        assertThat(json("POST", all, teacher, toEveryone).statusCode()).isEqualTo(403);
        assertThat(json("POST", all, null, toEveryone).statusCode()).isEqualTo(401);
        assertThat(json("POST", all, admin, announcement("offeringId", 999999999L)).statusCode())
                .isEqualTo(404);
        assertThat(json("POST", all, admin, announcement("batchId", 999999999L)).statusCode())
                .isEqualTo(404);
        assertThat(json("POST", all, admin, """
                {"offeringId":%d,"batchId":%d,"title":"a","body":"b"}
                """.formatted(offering.getId(), batch.getId())).statusCode()).isEqualTo(400);
        assertThat(json("POST", all, teacher, """
                {"offeringId":%d,"title":" ","body":"b"}
                """.formatted(offering.getId())).statusCode()).isEqualTo(400);
        assertThat(unread(student)).isZero();

        String mine = all + "/" + post(teacher, "offeringId", offering.getId());
        String byAdmin = all + "/" + post(admin, "offeringId", offering.getId());
        String text = "{\"title\":\"Room changed\",\"body\":\"Now in B2\"}";

        assertThat(json("PUT", mine, student, text).statusCode()).isEqualTo(403);
        assertThat(json("PUT", mine, otherTeacher, text).statusCode()).isEqualTo(403);
        assertThat(json("DELETE", mine, otherTeacher, "").statusCode()).isEqualTo(403);
        assertThat(json("PUT", byAdmin, teacher, text).statusCode()).isEqualTo(403);
        assertThat(json("DELETE", byAdmin, teacher, "").statusCode()).isEqualTo(403);

        // The notification follows the corrected text, and goes away with it.
        ok(json("PUT", mine, teacher, text));
        assertThat(list(student)).contains("Room changed", "Now in B2");
        ok(json("DELETE", mine, teacher, ""));
        assertThat(list(student)).doesNotContain("Room changed");
        assertThat(get(mine, admin).statusCode()).isEqualTo(404);

        // A teacher who lost the offering can no longer change the old post.
        String old = all + "/" + post(teacher, "offeringId", offering.getId());
        offering.setTeacher(null);
        offering = offerings.save(offering);
        assertThat(json("PUT", old, teacher, text).statusCode()).isEqualTo(403);
        ok(json("DELETE", old, admin, ""));
    }

    @Test
    void longTextIsShortenedInTheNotification() throws Exception {

        ok(json("POST", "/api/announcements", teacher, """
                {"offeringId":%d,"title":"%s","body":"%s"}
                """.formatted(offering.getId(), "t".repeat(200), "b".repeat(9000))));

        assertThat(list(student)).contains("b".repeat(497) + "...");
        ok(json("POST", "/api/assignments", teacher,
                assignment("PUBLISHED", 5).replace("Essay", "e".repeat(200))));
        assertThat(unread(student)).isEqualTo(2);
    }

    // =========================
    // THE USER'S OWN LIST
    // =========================

    @Test
    void readingAndPaging() throws Exception {

        for (int i = 0; i < 3; i++) {
            post(teacher, "offeringId", offering.getId());
        }

        var first = get("/api/notifications?limit=2", student).body();
        assertThat(first).contains("\"hasMore\":true");
        assertThat(count("\"id\":", first)).isEqualTo(2);
        String last = find(".*\"id\":(\\d+)", first);
        var second = get("/api/notifications?limit=2&before=" + last, student).body();
        assertThat(second).contains("\"hasMore\":false");
        assertThat(count("\"id\":", second)).isEqualTo(1);
        assertThat(count("\"id\":", get("/api/announcements?limit=1", student).body()))
                .isEqualTo(1);

        // Nobody else can touch it, and it looks as if it does not exist.
        String read = "/api/notifications/" + last + "/read";
        assertThat(json("PUT", read, classmate, "").statusCode()).isEqualTo(404);
        assertThat(json("PUT", read, admin, "").statusCode()).isEqualTo(404);
        assertThat(json("PUT", read, null, "").statusCode()).isEqualTo(401);
        assertThat(get("/api/notifications", null).statusCode()).isEqualTo(401);
        assertThat(unread(student)).isEqualTo(3);

        ok(json("PUT", read, student, ""));
        ok(json("PUT", read, student, ""));
        assertThat(unread(student)).isEqualTo(2);
        assertThat(get("/api/notifications?unread=true", student).body())
                .doesNotContain("\"id\":" + last + ",");

        // Opening one page reads only the notifications of that page.
        String link = find("\"link\":\"([^\"]+)\"", first);
        ok(json("PUT", "/api/notifications/read-all?link=" + link, student, ""));
        assertThat(unread(student)).isEqualTo(1);

        ok(json("PUT", "/api/notifications/read-all", student, ""));
        assertThat(unread(student)).isZero();
        assertThat(unread(classmate)).isEqualTo(3);
    }

    // =========================
    // HTTP HELPERS
    // =========================

    private String createAssignment(String status, int days) throws Exception {
        return find("^\\{\"id\":(\\d+)",
                ok(json("POST", "/api/assignments", teacher, assignment(status, days))));
    }

    private String assignment(String status, int days) {
        return """
                {"offeringId":%d,"title":"Essay","dueAt":"%s","maxMarks":20,
                 "weightPercent":10,"allowLate":false,"status":"%s"}
                """.formatted(offering.getId(), OffsetDateTime.now().plusDays(days), status);
    }

    // Saved directly: handing in over HTTP is tested in CourseworkIntegrationTests.
    private Long handIn(String assignmentId, String name) {

        Submission submission = new Submission();
        submission.setAssignment(assignments.findById(Long.valueOf(assignmentId)).orElseThrow());
        submission.setStudent(studentRepository.findAll().stream()
                .filter(s -> s.getEmail().equals(email(name)))
                .findFirst().orElseThrow());
        submission.setTextAnswer("my answer");
        submission.setStatus("SUBMITTED");
        submission.setSubmittedAt(OffsetDateTime.now());
        return submissions.save(submission).getId();
    }

    private static String marks(String marks, String submittedAt) {
        return "{\"marks\":" + marks + ",\"submittedAt\":\"" + submittedAt + "\"}";
    }

    private String post(String token, String field, Long id) throws Exception {
        return find("^\\{\"id\":(\\d+)",
                ok(json("POST", "/api/announcements", token, announcement(field, id))));
    }

    private String announcement(String field, Long id) {
        return "{\"" + field + "\":" + id + ",\"title\":\"Hello " + key + "\",\"body\":\"Text\"}";
    }

    private long unread(String token) throws Exception {
        return Long.parseLong(find("\"count\":(\\d+)",
                ok(get("/api/notifications/unread-count", token))));
    }

    private String list(String token) throws Exception {
        return ok(get("/api/notifications?limit=50", token));
    }

    private static int count(String part, String text) {
        return text.split(Pattern.quote(part), -1).length - 1;
    }

    private static String ok(HttpResponse<String> response) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return response.body();
    }

    private HttpResponse<String> get(String path, String token) throws Exception {
        return send(token, "GET", path, null);
    }

    private HttpResponse<String> json(
            String method, String path, String token, String body) throws Exception {
        return send(token, method, path, body);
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
        return jwtService.generateToken(email(name));
    }

    private User user(String name, String role) {
        return saveUser(email(name), role);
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
        return studentRepository.save(student);
    }

    private void enroll(Student student) {
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(offering.getCourse());
        enrollment.setOffering(offering);
        enrollments.save(enrollment);
    }
}
