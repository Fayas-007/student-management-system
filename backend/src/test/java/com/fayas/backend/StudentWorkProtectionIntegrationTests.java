package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.OffsetDateTime;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.SubmissionRepository;

/**
 * Bugs found when all parts were tested together: deletes that also deleted
 * students' work, and edits of an offering that already has students.
 * Runs only when TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StudentWorkProtectionIntegrationTests extends HttpTestSupport {

    @Autowired
    private AssignmentRepository assignments;
    @Autowired
    private SubmissionRepository submissions;

    private String key;
    private String admin;
    private User studentUser;
    private Long studentId;
    private long departmentId;
    private long termId;
    private long courseId;
    private long offeringId;
    private long enrollmentId;

    @BeforeEach
    void enrolledStudent() throws Exception {

        key = UUID.randomUUID().toString().substring(0, 8);
        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));
        studentUser = saveUser("student-" + key + "@test.local", "STUDENT");
        studentId = saveStudent(studentUser);

        departmentId = created(send(admin, "POST", "/api/departments",
                "{\"name\":\"Dep " + key + "\"}"));
        termId = createTerm("One");
        courseId = createCourse("A");
        offeringId = createOffering(courseId, termId);
        enrollmentId = enroll(offeringId);
    }

    @Test
    void submittedWorkOfAnUnenrolledStudentIsNotDeleted() throws Exception {

        long assignmentId = createAssignment(OffsetDateTime.now().plusDays(1));
        Long workId = handIn(assignmentId, false).getId();
        assertStatus(send(admin, "DELETE", "/api/enrollments/" + enrollmentId, null), 200);

        refused(send(admin, "DELETE", "/api/offerings/" + offeringId, null), "submitted work");
        refused(send(admin, "DELETE", "/api/students/" + studentId, null), "submitted work");
        refused(send(admin, "DELETE", "/api/users/" + studentUser.getId(), null), "submitted work");
        refused(send(admin, "PUT", "/api/users/" + studentUser.getId(), """
                {"email":"%s","role":"TEACHER","firstName":"A","lastName":"B"}
                """.formatted(studentUser.getEmail())), "submitted work");

        assertThat(submissions.existsById(workId)).isTrue();
    }

    @Test
    void examMarksOfAnUnenrolledStudentAreNotDeleted() throws Exception {

        long examId = created(send(admin, "POST", "/api/assessments", """
                {"offeringId":%d,"details":{"title":"Exam","kind":"EXAM","maxMarks":10,
                 "weightPercent":100,"published":false}}
                """.formatted(offeringId)));
        assertStatus(send(admin, "PUT", "/api/assessments/" + examId + "/marks",
                "{\"marks\":[{\"studentId\":" + studentId + ",\"marks\":5}]}"), 200);
        assertStatus(send(admin, "DELETE", "/api/enrollments/" + enrollmentId, null), 200);

        refused(send(admin, "DELETE", "/api/offerings/" + offeringId, null), "exam marks");
        refused(send(admin, "DELETE", "/api/students/" + studentId, null), "exam marks");
    }

    @Test
    void anOfferingWithoutWorkCanStillBeDeleted() throws Exception {

        createAssignment(OffsetDateTime.now().plusDays(1));
        assertStatus(send(admin, "DELETE", "/api/enrollments/" + enrollmentId, null), 200);

        assertStatus(send(admin, "DELETE", "/api/offerings/" + offeringId, null), 200);
        assertStatus(send(admin, "DELETE", "/api/students/" + studentId, null), 200);
    }

    @Test
    void aCourseWithGradesIsNotDeleted() throws Exception {

        setGrade("A");
        refused(send(admin, "DELETE", "/api/courses/" + courseId, null), "grades");

        // Without a grade it works as before.
        setGrade("");
        assertStatus(send(admin, "DELETE", "/api/courses/" + courseId, null), 200);
    }

    @Test
    void aCourseWithPublishedResultsIsNotDeleted() throws Exception {

        // Nobody handed anything in, so only the published result (0%) is lost.
        long assignmentId = createAssignment(OffsetDateTime.now().plusDays(1));
        endNow(assignmentId);
        assertStatus(send(admin, "POST",
                "/api/results/offerings/" + offeringId + "/publish", null), 200);

        refused(send(admin, "DELETE", "/api/courses/" + courseId, null), "grades");
    }

    @Test
    void theCourseOfAnOfferingWithStudentsCannotChange() throws Exception {

        long other = createCourse("B");

        refused(updateOffering(offeringId, other, termId), "subject cannot change");
        assertStatus(updateOffering(offeringId, courseId, termId), 200);

        assertStatus(send(admin, "DELETE", "/api/enrollments/" + enrollmentId, null), 200);
        assertStatus(updateOffering(offeringId, other, termId), 200);
    }

    @Test
    void movingAnOfferingCannotPutAStudentTwiceInOneTerm() throws Exception {

        long secondTerm = createTerm("Two");
        long retake = createOffering(courseId, secondTerm);
        enroll(retake);

        // Another batch, because the same course, term and batch is refused anyway.
        long programId = created(send(admin, "POST", "/api/programs", """
                {"departmentId":%d,"code":"P%s","name":"Program","level":"HND","durationMonths":12}
                """.formatted(departmentId, key)));
        long batchId = created(send(admin, "POST", "/api/batches",
                "{\"programId\":" + programId + ",\"name\":\"B\"}"));

        refused(send(admin, "PUT", "/api/offerings/" + retake, """
                {"courseId":%d,"termId":%d,"batchId":%d}
                """.formatted(courseId, termId, batchId)), "already enrolled");
        assertStatus(updateOffering(retake, courseId, createTerm("Three")), 200);
    }

    @Test
    void aLaterDueDateClearsTheLateFlagOnlyWhenTheWorkIsNowOnTime() throws Exception {

        long assignmentId = createAssignment(OffsetDateTime.now().plusDays(1));
        endNow(assignmentId);
        Long workId = handIn(assignmentId, true).getId();

        assertStatus(moveDueDate(assignmentId, OffsetDateTime.now().minusMinutes(30)), 200);
        assertThat(submissions.findById(workId).orElseThrow().isLate()).isTrue();

        assertStatus(moveDueDate(assignmentId, OffsetDateTime.now().plusDays(1)), 200);
        assertThat(submissions.findById(workId).orElseThrow().isLate()).isFalse();

        // An earlier due date never makes finished work late.
        assertStatus(moveDueDate(assignmentId, OffsetDateTime.now().minusHours(3)), 200);
        assertThat(submissions.findById(workId).orElseThrow().isLate()).isFalse();
    }

    @Test
    void inputThatIsTooBigIs400() throws Exception {

        assertStatus(send(admin, "GET", "/api/students?page=2147483647&size=100", null), 400);

        // 40 letters, 120 bytes.
        HttpResponse<String> response = send(admin, "POST", "/api/users", """
                {"email":"long-%s@test.local","password":"%s","role":"STUDENT"}
                """.formatted(key, "\u0d85".repeat(40)));
        assertStatus(response, 400);
        assertThat(response.body()).contains("Password is too long");
    }

    // ---------- helpers ----------

    private void refused(HttpResponse<String> response, String reason) {
        assertStatus(response, 409);
        assertThat(response.body()).contains(reason);
    }

    private long createTerm(String name) throws Exception {
        return created(send(admin, "POST", "/api/terms", """
                {"name":"%s %s","startDate":"2026-01-01","endDate":"2026-06-30"}
                """.formatted(name, key)));
    }

    private long createCourse(String code) throws Exception {
        return created(send(admin, "POST", "/api/courses", """
                {"departmentId":%d,"code":"%s-%s","name":"Course","credits":3}
                """.formatted(departmentId, code, key)));
    }

    private long createOffering(long course, long term) throws Exception {
        return created(send(admin, "POST", "/api/offerings",
                "{\"courseId\":" + course + ",\"termId\":" + term + "}"));
    }

    private HttpResponse<String> updateOffering(long id, long course, long term) throws Exception {
        return send(admin, "PUT", "/api/offerings/" + id,
                "{\"courseId\":" + course + ",\"termId\":" + term + "}");
    }

    private long enroll(long offering) throws Exception {
        return created(send(admin, "POST", "/api/enrollments",
                "{\"studentId\":" + studentId + ",\"offeringId\":" + offering + "}"));
    }

    private void setGrade(String grade) throws Exception {
        assertStatus(send(admin, "PUT", "/api/enrollments/" + enrollmentId, """
                {"studentId":%d,"offeringId":%d,"grade":"%s"}
                """.formatted(studentId, offeringId, grade)), 200);
    }

    private long createAssignment(OffsetDateTime dueAt) throws Exception {
        return created(send(admin, "POST", "/api/assignments", """
                {"offeringId":%d,"title":"Essay","dueAt":"%s","maxMarks":10,"weightPercent":100,
                 "allowLate":false,"status":"PUBLISHED"}
                """.formatted(offeringId, dueAt)));
    }

    private HttpResponse<String> moveDueDate(long id, OffsetDateTime dueAt) throws Exception {
        return send(admin, "PUT", "/api/assignments/" + id, """
                {"title":"Essay","dueAt":"%s","maxMarks":10,"weightPercent":100,
                 "allowLate":true,"status":"PUBLISHED"}
                """.formatted(dueAt));
    }

    private void endNow(long assignmentId) {
        var assignment = assignments.findById(assignmentId).orElseThrow();
        assignment.setDueAt(OffsetDateTime.now().minusHours(1));
        assignments.save(assignment);
    }

    private Submission handIn(long assignmentId, boolean late) {
        Submission work = new Submission();
        work.setAssignment(assignments.findById(assignmentId).orElseThrow());
        work.setStudent(studentRepository.findById(studentId).orElseThrow());
        work.setTextAnswer("My answer");
        work.setStatus("SUBMITTED");
        work.setSubmittedAt(OffsetDateTime.now());
        work.setLate(late);
        return submissions.save(work);
    }
}
