package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.User;

/**
 * Programs, curriculum, batches, terms and teacher profiles over real HTTP,
 * against a real PostgreSQL.
 *
 * These tests write data, so they never use DB_URL from .env. They run only
 * when TEST_DB_URL points at an empty database on this computer, and are
 * skipped otherwise. TEST_DB_USERNAME and TEST_DB_PASSWORD are optional.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ProgramsIntegrationTests extends HttpTestSupport {

    private String key;
    private String admin;
    private String teacher;
    private String student;
    private Long studentId;
    private long departmentId;
    private long programId;

    @BeforeEach
    void createPeopleAndProgram() throws Exception {

        key = UUID.randomUUID().toString().substring(0, 8);

        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));

        User studentUser = saveUser("student-" + key + "@test.local", "STUDENT");
        student = token(studentUser);
        studentId = saveStudent(studentUser);

        departmentId = created(send(admin, "POST", "/api/departments",
                "{\"name\":\"Department " + key + "\"}"));

        String email = "teacher-" + key + "@test.local";
        created(send(admin, "POST", "/api/users", """
                {"email":"%s","password":"password123","role":"TEACHER","firstName":"Nimal",
                 "lastName":"Perera","phone":"0771234567","jobTitle":"Lecturer","departmentId":%d}
                """.formatted(email, departmentId)));
        teacher = token(userRepository.findByEmail(email).orElseThrow());

        programId = created(createProgram("hnd-" + key, departmentId));
    }

    // =========================
    // WHO MAY DO WHAT
    // =========================

    @Test
    void onlyAdminsChangeTheStructureAndStudentsCannotReadBatches() throws Exception {

        for (String token : new String[] { teacher, student }) {
            assertStatus(send(token, "GET", "/api/programs", null), 200);
            assertStatus(send(token, "GET", "/api/programs/" + programId + "/courses", null), 200);
            assertStatus(send(token, "GET", "/api/terms", null), 200);

            assertStatus(send(token, "POST", "/api/programs", "{}"), 403);
            assertStatus(send(token, "PUT", "/api/programs/" + programId, "{}"), 403);
            assertStatus(send(token, "DELETE", "/api/programs/" + programId, null), 403);
            assertStatus(send(token, "POST", "/api/programs/" + programId + "/courses", "{}"), 403);
            assertStatus(send(token, "POST", "/api/batches", "{}"), 403);
            assertStatus(send(token, "PUT", "/api/batches/1/students", "{}"), 403);
            assertStatus(send(token, "DELETE", "/api/batches/1/students/1", null), 403);
            assertStatus(send(token, "POST", "/api/terms", "{}"), 403);
            assertStatus(send(token, "POST", "/api/offerings/from-curriculum", "{}"), 403);
            assertStatus(send(token, "GET", "/api/teachers", null), 403);
        }

        assertStatus(send(teacher, "GET", "/api/batches", null), 200);
        assertStatus(send(student, "GET", "/api/batches", null), 403);
        assertStatus(send(student, "GET", "/api/batches/1/students", null), 403);
        assertStatus(send(student, "GET", "/api/teachers/me", null), 403);

        assertStatus(send(null, "GET", "/api/programs", null), 401);
        assertStatus(send("not-a-token", "GET", "/api/teachers/me", null), 401);
    }

    // =========================
    // PROGRAMS
    // =========================

    @Test
    void programCodeIsUpperCaseAndUnique() throws Exception {

        assertThat(this.<String>read(
                send(admin, "GET", "/api/programs/" + programId, null), "$.code"))
                .isEqualTo(("hnd-" + key).toUpperCase());

        HttpResponse<String> duplicate = createProgram("HnD-" + key, departmentId);
        assertStatus(duplicate, 409);
        assertThat(duplicate.body()).contains("A program with that code already exists");
    }

    @Test
    void programInputIsChecked() throws Exception {

        for (int months : new int[] { 0, 121 }) {
            assertStatus(send(admin, "POST", "/api/programs", """
                    {"departmentId":%d,"code":"X-%s","name":"X","level":"HND","durationMonths":%d}
                    """.formatted(departmentId, key, months)), 400);
        }

        assertStatus(createProgram("X-" + key, 999999999L), 400);
        assertStatus(send(admin, "GET", "/api/programs/999999999", null), 404);
    }

    @Test
    void programWithBatchesCannotBeDeletedOrMoved() throws Exception {

        long batchId = created(createBatch("25.1", programId, "2026-01-31"));

        HttpResponse<String> refused = send(admin, "DELETE", "/api/programs/" + programId, null);
        assertStatus(refused, 409);
        assertThat(refused.body()).contains("has batches");

        long other = created(send(admin, "POST", "/api/departments",
                "{\"name\":\"Other " + key + "\"}"));
        assertStatus(send(admin, "PUT", "/api/programs/" + programId,
                programJson("hnd-" + key, other, "ACTIVE")), 409);

        assertStatus(send(admin, "DELETE", "/api/batches/" + batchId, null), 200);
        addCourse(1);
        assertStatus(send(admin, "DELETE", "/api/programs/" + programId, null), 200);
        assertStatus(send(admin, "GET", "/api/programs/" + programId, null), 404);
    }

    // =========================
    // BATCHES
    // =========================

    @Test
    void batchTakesDepartmentAndEndDateFromItsProgram() throws Exception {

        HttpResponse<String> batch = createBatch("25.1", programId, "2026-08-31");

        assertStatus(batch, 200);
        assertThat(this.<Integer>read(batch, "$.departmentId")).isEqualTo((int) departmentId);
        // 24 months later. Months of different length would end on the last day.
        assertThat(this.<String>read(batch, "$.expectedEndDate")).isEqualTo("2028-08-31");

        HttpResponse<String> noDate = send(admin, "POST", "/api/batches",
                "{\"programId\":" + programId + ",\"name\":\"25.2\"}");
        assertThat(this.<String>read(noDate, "$.expectedEndDate")).isNull();

        HttpResponse<String> duplicate = createBatch("25.1", programId, "2026-01-01");
        assertStatus(duplicate, 409);
        assertThat(duplicate.body()).contains("already has a batch with that name");

        assertStatus(send(admin, "POST", "/api/batches", "{\"name\":\"No program\"}"), 400);

        long otherProgram = created(createProgram("other-" + key, departmentId));
        assertThat(this.<Integer>read(
                send(admin, "GET", "/api/batches?programId=" + programId, null), "$.length()"))
                .isEqualTo(2);
        assertThat(this.<Integer>read(
                send(admin, "GET", "/api/batches?programId=" + otherProgram, null), "$.length()"))
                .isZero();
    }

    @Test
    void archivedProgramTakesNoNewBatchButItsOwnCanBeEdited() throws Exception {

        long batchId = created(createBatch("25.1", programId, "2026-01-01"));

        assertStatus(send(admin, "PUT", "/api/programs/" + programId,
                programJson("hnd-" + key, departmentId, "ARCHIVED")), 200);

        assertStatus(createBatch("25.2", programId, "2026-01-01"), 409);
        assertStatus(send(admin, "PUT", "/api/batches/" + batchId, """
                {"programId":%d,"name":"25.1b","status":"GRADUATED"}
                """.formatted(programId)), 200);
    }

    @Test
    void studentsAreAssignedAllOrNoneAndRemoved() throws Exception {

        long batchId = created(createBatch("25.1", programId, "2026-01-01"));
        String path = "/api/batches/" + batchId + "/students";
        Long second = saveStudent(saveUser("second-" + key + "@test.local", "STUDENT"));

        assertStatus(send(admin, "PUT", path,
                "{\"studentIds\":[" + studentId + ",999999999]}"), 400);
        assertThat(this.<Integer>read(send(admin, "GET", path, null), "$.length()")).isZero();

        assertStatus(send(admin, "PUT", path, "{\"studentIds\":[]}"), 400);

        // Two calls: the second adds to the first, it does not replace it.
        assertStatus(send(admin, "PUT", path, "{\"studentIds\":[" + studentId + "]}"), 200);
        HttpResponse<String> both = send(admin, "PUT", path, "{\"studentIds\":[" + second + "]}");
        assertStatus(both, 200);
        assertThat(this.<Integer>read(both, "$.length()")).isEqualTo(2);

        assertStatus(send(admin, "DELETE", path + "/" + studentId, null), 200);
        assertStatus(send(admin, "DELETE", path + "/" + studentId, null), 404);
        assertThat(this.<Integer>read(send(teacher, "GET", path, null), "$.length()")).isEqualTo(1);
    }

    // =========================
    // TERMS
    // =========================

    @Test
    void makingTheCurrentTermCurrentAgainKeepsItCurrent() throws Exception {

        long first = created(createTerm("First " + key, "2026-01-01", "2026-06-30"));
        long second = created(createTerm("Second " + key, "2026-07-01", "2026-12-31"));

        for (long id : new long[] { first, second, second }) {
            assertStatus(send(admin, "PUT", "/api/terms/" + id + "/current", null), 200);
        }

        HttpResponse<String> terms = send(admin, "GET", "/api/terms", null);
        assertThat(this.<java.util.List<Integer>>read(terms, "$[?(@.current == true)].id"))
                .containsExactly((int) second);

        // An unknown term changes nothing.
        assertStatus(send(admin, "PUT", "/api/terms/999999999/current", null), 404);
        assertThat(this.<java.util.List<Integer>>read(
                send(admin, "GET", "/api/terms", null), "$[?(@.current == true)].id"))
                .containsExactly((int) second);

        assertStatus(createTerm("first " + key, "2027-01-01", "2027-06-30"), 409);
        assertStatus(createTerm("Backwards " + key, "2027-06-30", "2027-01-01"), 400);
    }

    // =========================
    // CURRICULUM AND OFFERINGS
    // =========================

    @Test
    void curriculumCreatesOneOfferingPerCourseAndIsSafeToRunTwice() throws Exception {

        long courseA = addCourse(1);
        addCourse(1);
        addCourse(2);

        String coursePath = "/api/programs/" + programId + "/courses";
        assertStatus(send(admin, "POST", coursePath,
                "{\"courseId\":" + courseA + ",\"semester\":2}"), 409);
        assertStatus(send(admin, "POST", coursePath,
                "{\"courseId\":" + courseA + ",\"semester\":0}"), 400);

        long batchId = created(createBatch("25.1", programId, "2026-01-01"));
        long termId = created(createTerm("Term " + key, "2026-01-01", "2026-06-30"));
        String body = "{\"batchId\":" + batchId + ",\"semester\":%d,\"termId\":" + termId + "}";

        HttpResponse<String> first = send(admin, "POST",
                "/api/offerings/from-curriculum", body.formatted(1));
        assertStatus(first, 200);
        assertThat(this.<Integer>read(first, "$.created.length()")).isEqualTo(2);
        assertThat(this.<String>read(first, "$.created[0].startDate")).isEqualTo("2026-01-01");
        assertThat(this.<Integer>read(first, "$.created[0].batchId")).isEqualTo((int) batchId);

        // Move one course from semester 2 to 1: only that one is new.
        assertStatus(send(admin, "PUT", coursePath + "/" + courseIn(2),
                "{\"semester\":1}"), 200);
        HttpResponse<String> again = send(admin, "POST",
                "/api/offerings/from-curriculum", body.formatted(1));
        assertThat(this.<Integer>read(again, "$.created.length()")).isEqualTo(1);
        assertThat(this.<Integer>read(again, "$.skipped.length()")).isEqualTo(2);

        assertStatus(send(admin, "POST", "/api/offerings/from-curriculum", body.formatted(5)), 400);

        assertStatus(send(admin, "DELETE", coursePath + "/" + courseA, null), 200);
        assertStatus(send(admin, "DELETE", coursePath + "/" + courseA, null), 404);
    }

    @Test
    void coursesAreCoreUnlessTheyAreMadeElective() throws Exception {

        long courseId = addCourse(1);
        String path = "/api/programs/" + programId + "/courses";

        assertThat(this.<Boolean>read(send(admin, "GET", path, null), "$[0].core")).isTrue();

        assertStatus(send(admin, "PUT", path + "/" + courseId,
                "{\"semester\":1,\"core\":false}"), 200);

        // Changing only the semester keeps it elective.
        assertStatus(send(admin, "PUT", path + "/" + courseId, "{\"semester\":2}"), 200);

        HttpResponse<String> saved = send(admin, "GET", path, null);
        assertThat(this.<Integer>read(saved, "$.length()")).isEqualTo(1);
        assertThat(this.<Boolean>read(saved, "$[0].core")).isFalse();
        assertThat(this.<Integer>read(saved, "$[0].semester")).isEqualTo(2);
    }

    @Test
    void courseInACurriculumCannotBeDeleted() throws Exception {

        long courseId = addCourse(1);

        HttpResponse<String> refused = send(admin, "DELETE", "/api/courses/" + courseId, null);
        assertStatus(refused, 409);
        assertThat(refused.body()).contains("in the curriculum of a program");

        assertStatus(send(admin, "DELETE",
                "/api/programs/" + programId + "/courses/" + courseId, null), 200);
        assertStatus(send(admin, "DELETE", "/api/courses/" + courseId, null), 200);
    }

    // =========================
    // TEACHER PROFILE
    // =========================

    @Test
    void teacherIsCreatedWithAProfileAndReadsIt() throws Exception {

        HttpResponse<String> me = send(teacher, "GET", "/api/teachers/me", null);

        assertStatus(me, 200);
        assertThat(this.<String>read(me, "$.firstName")).isEqualTo("Nimal");
        assertThat(this.<String>read(me, "$.jobTitle")).isEqualTo("Lecturer");
        assertThat(this.<Integer>read(me, "$.departmentId")).isEqualTo((int) departmentId);
    }

    @Test
    void editingATeacherKeepsWhatWasNotSentAndClearsWhatWasEmptied() throws Exception {

        String email = "teacher-" + key + "@test.local";
        String path = "/api/users/" + userRepository.findByEmail(email).orElseThrow().getId();

        HttpResponse<String> kept = send(admin, "PUT", path, """
                {"email":"%s","role":"TEACHER","lastName":"Silva"}
                """.formatted(email));
        assertStatus(kept, 200);
        assertThat(this.<String>read(kept, "$.firstName")).isEqualTo("Nimal");
        assertThat(this.<String>read(kept, "$.lastName")).isEqualTo("Silva");
        assertThat(this.<String>read(kept, "$.jobTitle")).isEqualTo("Lecturer");
        assertThat(this.<Integer>read(kept, "$.departmentId")).isEqualTo((int) departmentId);

        HttpResponse<String> cleared = send(admin, "PUT", path, """
                {"email":"%s","role":"TEACHER","jobTitle":"","departmentId":null}
                """.formatted(email));
        assertStatus(cleared, 200);
        assertThat(this.<String>read(cleared, "$.jobTitle")).isNull();
        assertThat(this.<Integer>read(cleared, "$.departmentId")).isNull();
        assertThat(this.<String>read(cleared, "$.phone")).isEqualTo("0771234567");

        assertStatus(send(admin, "PUT", path, """
                {"email":"%s","role":"TEACHER","departmentId":999999999}
                """.formatted(email)), 400);
    }

    // =========================
    // HELPERS
    // =========================

    private HttpResponse<String> createProgram(String code, long department) throws Exception {
        return send(admin, "POST", "/api/programs", programJson(code, department, "ACTIVE"));
    }

    private String programJson(String code, long department, String status) {
        return """
                {"departmentId":%d,"code":"%s","name":"HND in Computing","level":"HND",
                 "durationMonths":24,"status":"%s"}
                """.formatted(department, code, status);
    }

    private HttpResponse<String> createBatch(String name, long program, String start) throws Exception {
        return send(admin, "POST", "/api/batches", """
                {"programId":%d,"name":"%s","startDate":"%s"}
                """.formatted(program, name, start));
    }

    private HttpResponse<String> createTerm(String name, String start, String end) throws Exception {
        return send(admin, "POST", "/api/terms", """
                {"name":"%s","startDate":"%s","endDate":"%s"}
                """.formatted(name, start, end));
    }

    // Makes a new course and adds it to the program.
    private long addCourse(int semester) throws Exception {

        long id = created(send(admin, "POST", "/api/courses", """
                {"departmentId":%d,"code":"%s","name":"Course","credits":3}
                """.formatted(departmentId, UUID.randomUUID().toString().substring(0, 12))));

        assertStatus(send(admin, "POST", "/api/programs/" + programId + "/courses",
                "{\"courseId\":" + id + ",\"semester\":" + semester + "}"), 200);
        return id;
    }

    private int courseIn(int semester) throws Exception {
        return this.<java.util.List<Integer>>read(
                send(admin, "GET", "/api/programs/" + programId + "/courses", null),
                "$[?(@.semester == " + semester + ")].courseId").get(0);
    }
}
