package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.SubmissionRepository;
import com.fayas.backend.repository.TeacherRepository;

/**
 * The numbers of the institute, and the list of work that waits for marks.
 * Runs only when TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StatsAndWaitingWorkIntegrationTests extends HttpTestSupport {

    @Autowired
    private TeacherRepository teachers;
    @Autowired
    private AssignmentRepository assignments;
    @Autowired
    private SubmissionRepository submissions;

    private String key;
    private String admin;
    private String teacher;
    private String otherTeacher;
    private String student;
    private long departmentId;
    private long termId;
    private Long waitingId;
    private Long otherWaitingId;

    // Two teachers with one course each. In both courses one student has handed in work.
    @BeforeEach
    void createData() throws Exception {

        key = UUID.randomUUID().toString().substring(0, 8);
        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));
        User user = saveUser("student-" + key + "@test.local", "STUDENT");
        student = token(user);
        Long studentId = saveStudent(user);

        departmentId = created(send(admin, "POST", "/api/departments",
                "{\"name\":\"Dep " + key + "\"}"));
        termId = created(send(admin, "POST", "/api/terms", """
                {"name":"Term %s","startDate":"2026-01-01","endDate":"2026-06-30"}
                """.formatted(key)));

        User first = saveUser("teacher-" + key + "@test.local", "TEACHER");
        User second = saveUser("second-" + key + "@test.local", "TEACHER");
        teacher = token(first);
        otherTeacher = token(second);
        waitingId = handIn(studentId, assignmentOf(first, teacher, "A"));
        otherWaitingId = handIn(studentId, assignmentOf(second, otherTeacher, "B"));
    }

    @Test
    void aTeacherGetsOnlyTheWorkOfTheirOwnCourses() throws Exception {

        assertThat(waiting(teacher)).containsExactly(waitingId.intValue());
        assertThat(waiting(otherTeacher)).containsExactly(otherWaitingId.intValue());
        assertThat(waiting(admin)).contains(waitingId.intValue(), otherWaitingId.intValue());
        assertThat(this.<String>read(send(teacher, "GET", "/api/submissions/waiting", null),
                "$[0].studentName")).isEqualTo("Test Student");
    }

    @Test
    void markedWorkDoesNotWaitAnyMore() throws Exception {

        assertStatus(send(teacher, "PUT", "/api/submissions/" + waitingId + "/grade", """
                {"marks":5,"submittedAt":"%s"}
                """.formatted(submissions.findById(waitingId).orElseThrow().getSubmittedAt())), 200);

        assertThat(waiting(teacher)).isEmpty();
    }

    @Test
    void theNumbersAreTheSameAsInTheLists() throws Exception {

        HttpResponse<String> stats = send(admin, "GET", "/api/stats", null);
        assertStatus(stats, 200);

        assertNumber(stats, "accounts", "/api/users?page=0&size=1");
        assertNumber(stats, "waitingAccounts", "/api/users?state=waiting&page=0&size=1");
        assertNumber(stats, "approvedStudents",
                "/api/users?role=STUDENT&state=approved&page=0&size=1");
        assertNumber(stats, "students", "/api/users?role=STUDENT&page=0&size=1");
        assertNumber(stats, "teachers", "/api/users?role=TEACHER&page=0&size=1");
        assertNumber(stats, "admins", "/api/users?role=ADMIN&page=0&size=1");
        assertNumber(stats, "studentsWithoutBatch", "/api/students?noBatch=true&page=0&size=1");
        assertNumber(stats, "enrollments", "/api/enrollments?page=0&size=1");
        assertNumber(stats, "courses", "/api/courses?page=0&size=1");
        assertNumber(stats, "offeringsWithoutTeacher",
                "/api/offerings?noTeacher=true&status=OPEN&page=0&size=1");
        assertThat(this.<Integer>read(stats, "$.departments")).isEqualTo(
                this.<Integer>read(send(admin, "GET", "/api/departments", null), "$.length()"));
        assertThat(this.<Integer>read(stats, "$.programs")).isEqualTo(
                this.<Integer>read(send(admin, "GET", "/api/programs", null), "$.length()"));
    }

    @Test
    void othersMayNotAsk() throws Exception {

        assertStatus(send(teacher, "GET", "/api/stats", null), 403);
        assertStatus(send(student, "GET", "/api/stats", null), 403);
        assertStatus(send(null, "GET", "/api/stats", null), 401);
        assertStatus(send(student, "GET", "/api/submissions/waiting", null), 403);
        assertStatus(send(null, "GET", "/api/submissions/waiting", null), 401);
    }

    // The account is read again for each request, so a change counts at once.
    @Test
    void aRoleChangeCountsAtOnce() throws Exception {

        assertStatus(send(admin, "GET", "/api/stats", null), 200);

        User user = userRepository.findByEmail("admin-" + key + "@test.local").orElseThrow();
        user.setRole("STUDENT");
        userRepository.save(user);
        assertStatus(send(admin, "GET", "/api/stats", null), 403);

        userRepository.delete(user);
        assertStatus(send(admin, "GET", "/api/stats", null), 401);
    }

    private void assertNumber(HttpResponse<String> stats, String name, String list) throws Exception {
        assertThat(this.<Integer>read(stats, "$." + name)).as(name)
                .isEqualTo(this.<Integer>read(send(admin, "GET", list, null), "$.totalItems"));
    }

    private List<Integer> waiting(String token) throws Exception {
        HttpResponse<String> response = send(token, "GET", "/api/submissions/waiting", null);
        assertStatus(response, 200);
        return read(response, "$[*].id");
    }

    private long assignmentOf(User user, String token, String code) throws Exception {

        Teacher t = new Teacher();
        t.setUser(user);
        t.setFirstName("Teacher");
        t.setLastName(code);
        t.setEmail(user.getEmail());
        long teacherId = teachers.save(t).getId();

        long courseId = created(send(admin, "POST", "/api/courses", """
                {"code":"%s-%s","name":"Course","departmentId":%d,"credits":3}
                """.formatted(code, key, departmentId)));
        long offeringId = created(send(admin, "POST", "/api/offerings", """
                {"courseId":%d,"termId":%d,"teacherId":%d}
                """.formatted(courseId, termId, teacherId)));

        return created(send(token, "POST", "/api/assignments", """
                {"offeringId":%d,"title":"Essay","dueAt":"%s","maxMarks":10,"weightPercent":10,
                 "allowLate":false,"status":"PUBLISHED"}
                """.formatted(offeringId, OffsetDateTime.now().plusDays(3))));
    }

    private Long handIn(Long studentId, long assignmentId) {
        Submission work = new Submission();
        work.setAssignment(assignments.findById(assignmentId).orElseThrow());
        work.setStudent(studentRepository.findById(studentId).orElseThrow());
        work.setTextAnswer("My answer");
        work.setStatus("SUBMITTED");
        work.setSubmittedAt(OffsetDateTime.now());
        work.setLate(false);
        return submissions.save(work).getId();
    }
}
