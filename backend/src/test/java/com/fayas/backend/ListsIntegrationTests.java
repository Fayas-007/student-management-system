package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.User;

/**
 * Pages, search, filters and input checks of the long lists.
 * Runs only when TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ListsIntegrationTests extends HttpTestSupport {

    private String key;
    private String admin;
    private String teacher;
    private String otherTeacher;
    private String student;
    private Long studentId;
    private Long otherStudentId;
    private long departmentId;
    private long courseA;
    private long termId;
    private long batchId;
    private long offeringA;
    private long offeringB;
    private long enrollmentA;
    private long enrollmentB;

    // Two courses in one term. Offering A: the teacher, one student.
    // Offering B: nobody teaches it, the other student.
    @BeforeEach
    void createData() throws Exception {

        key = UUID.randomUUID().toString().substring(0, 8);
        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));

        User user = saveUser("student-" + key + "@test.local", "STUDENT");
        student = token(user);
        studentId = saveStudent(user);
        otherStudentId = saveStudent(saveUser("other-" + key + "@test.local", "STUDENT"));

        departmentId = created(send(admin, "POST", "/api/departments",
                "{\"name\":\"Dep " + key + "\"}"));

        long teacherId = createTeacher("Nimal", "teacher-");
        teacher = token(userRepository.findByEmail("teacher-" + key + "@test.local").orElseThrow());
        createTeacher("Kamal", "second-");
        otherTeacher = token(userRepository.findByEmail("second-" + key + "@test.local").orElseThrow());

        long programId = created(send(admin, "POST", "/api/programs", """
                {"departmentId":%d,"code":"P%s","name":"Program","level":"Diploma","durationMonths":12}
                """.formatted(departmentId, key)));
        batchId = created(send(admin, "POST", "/api/batches",
                "{\"programId\":" + programId + ",\"name\":\"B-" + key + "\"}"));
        assertStatus(send(admin, "PUT", "/api/batches/" + batchId + "/students",
                "{\"studentIds\":[" + studentId + "]}"), 200);

        courseA = createCourse("A-" + key, "Algebra 100%");
        long courseB = createCourse("B-" + key, "Biology");
        termId = created(send(admin, "POST", "/api/terms", """
                {"name":"Term %s","startDate":"2026-01-01","endDate":"2026-06-30"}
                """.formatted(key)));

        offeringA = created(send(admin, "POST", "/api/offerings", """
                {"courseId":%d,"termId":%d,"teacherId":%d,"batchId":%d}
                """.formatted(courseA, termId, teacherId, batchId)));
        offeringB = created(send(admin, "POST", "/api/offerings",
                "{\"courseId\":" + courseB + ",\"termId\":" + termId + "}"));

        enrollmentA = enroll(studentId, offeringA);
        enrollmentB = enroll(otherStudentId, offeringB);
    }

    // =========================
    // PAGES
    // =========================

    @Test
    void withoutPageTheOldListComesBackAndWithPageOnlyThatPage() throws Exception {

        for (String path : List.of("/api/users", "/api/students", "/api/courses",
                "/api/offerings", "/api/enrollments", "/api/batches")) {

            HttpResponse<String> all = get(admin, path);
            assertStatus(all, 200);
            assertThat(all.body()).startsWith("[");

            HttpResponse<String> page = get(admin, path + "?page=0&size=1");
            assertStatus(page, 200);
            assertThat(this.<Integer>read(page, "$.items.length()")).isEqualTo(1);
            assertThat(this.<Integer>read(page, "$.totalItems"))
                    .isEqualTo(this.<Integer>read(all, "$.length()"));
            assertThat(this.<Integer>read(page, "$.totalPages"))
                    .isEqualTo(this.<Integer>read(page, "$.totalItems"));
        }
    }

    @Test
    void pagesDoNotOverlapAndGoInOrder() throws Exception {

        String list = "/api/courses?departmentId=" + departmentId + "&size=1&sort=name&dir=desc";

        assertThat(this.<String>read(get(admin, list + "&page=0"), "$.items[0].name"))
                .isEqualTo("Biology");
        assertThat(this.<String>read(get(admin, list + "&page=1"), "$.items[0].name"))
                .isEqualTo("Algebra 100%");
        assertThat(total(get(admin, list + "&page=9"))).isEqualTo(2);
    }

    @Test
    void everySortColumnWorksAndOthersAreRefused() throws Exception {

        assertSorts("/api/users", "name", "email", "role", "createdAt");
        assertSorts("/api/students", "name", "email", "batch", "createdAt");
        assertSorts("/api/courses", "code", "name", "credits", "createdAt");
        assertSorts("/api/offerings", "term", "course", "teacher", "batch", "status");
        assertSorts("/api/enrollments", "student", "course", "term", "enrolledAt");
        assertSorts("/api/batches", "name", "program", "startDate", "status");

        assertStatus(get(admin, "/api/users?page=0&sort=passwordHash"), 400);
        assertStatus(get(admin, "/api/users?page=0&sort=name&dir=sideways"), 400);
        assertStatus(get(admin, "/api/users?page=-1"), 400);
        assertStatus(get(admin, "/api/users?page=0&size=0"), 400);
        assertStatus(get(admin, "/api/users?page=0&size=101"), 400);

        HttpResponse<String> letters = get(admin, "/api/users?page=abc");
        assertStatus(letters, 400);
        assertThat(this.<String>read(letters, "$.message")).isEqualTo("Page has the wrong format");
        assertStatus(get(admin, "/api/students?page=0&batchId=abc"), 400);
    }

    // =========================
    // SEARCH AND FILTERS
    // =========================

    @Test
    void searchAndFiltersFindTheRightRows() throws Exception {

        // One admin, two students, two teachers.
        assertThat(total(get(admin, "/api/users?page=0&search=" + key))).isEqualTo(5);
        assertThat(total(get(admin, "/api/users?page=0&role=teacher&search=" + key))).isEqualTo(2);
        assertStatus(get(admin, "/api/users?page=0&role=boss"), 400);
        assertThat(this.<List<String>>read(
                get(admin, "/api/users?page=0&size=100&search=NIMAL%20per"), "$.items[*].email"))
                .contains("teacher-" + key + "@test.local");

        assertThat(total(get(admin, "/api/students?page=0&batchId=" + batchId))).isEqualTo(1);
        assertThat(this.<Integer>read(
                get(admin, "/api/students?page=0&noBatch=true&search=" + key), "$.items[0].id"))
                .isEqualTo(otherStudentId.intValue());

        // % is a character here, not a wildcard.
        assertThat(total(get(admin, "/api/courses?page=0&search=100%25&departmentId=" + departmentId)))
                .isEqualTo(1);
        assertThat(total(get(admin, "/api/courses?page=0&search=%25&departmentId=" + departmentId)))
                .isEqualTo(1);

        assertThat(total(get(admin, "/api/offerings?page=0&termId=" + termId))).isEqualTo(2);
        assertThat(total(get(admin, "/api/offerings?page=0&noTeacher=true&termId=" + termId)))
                .isEqualTo(1);
        assertThat(total(get(admin, "/api/offerings?page=0&status=CLOSED&termId=" + termId)))
                .isZero();
        assertThat(total(get(admin, "/api/offerings?page=0&batchId=" + batchId))).isEqualTo(1);

        HttpResponse<String> enrollments = get(admin, "/api/enrollments?page=0&courseId=" + courseA);
        assertThat(total(enrollments)).isEqualTo(1);
        assertThat(this.<String>read(enrollments, "$.items[0].studentName")).isEqualTo("Test Student");
        assertThat(this.<String>read(enrollments, "$.items[0].courseCode"))
                .isEqualTo(("A-" + key).toUpperCase());

        assertThat(total(get(admin, "/api/batches?page=0&status=ACTIVE&search=p" + key))).isEqualTo(1);
    }

    // =========================
    // WHO SEES WHAT
    // =========================

    @Test
    void teachersSeeOnlyTheirOwnOfferingsAndEnrollments() throws Exception {

        assertThat(this.<List<Integer>>read(get(teacher, "/api/enrollments"), "$[*].id"))
                .containsExactly((int) enrollmentA);
        assertThat(this.<List<Integer>>read(get(teacher, "/api/enrollments?page=0"), "$.items[*].id"))
                .containsExactly((int) enrollmentA);
        assertThat(total(get(teacher, "/api/enrollments?page=0&offeringId=" + offeringB))).isZero();
        assertStatus(get(teacher, "/api/enrollments/" + enrollmentA), 200);
        assertStatus(get(teacher, "/api/enrollments/" + enrollmentB), 403);
        assertStatus(get(otherTeacher, "/api/enrollments/" + enrollmentA), 403);
        assertThat(total(get(otherTeacher, "/api/enrollments?page=0"))).isZero();

        assertThat(total(get(teacher, "/api/offerings?page=0"))).isEqualTo(1);
        assertThat(total(get(teacher, "/api/offerings?page=0&noTeacher=true"))).isZero();
        assertThat(total(get(otherTeacher, "/api/offerings?page=0&termId=" + termId))).isZero();
    }

    @Test
    void studentsSeeOnlyTheirOwnEnrollmentsWhateverTheyAskFor() throws Exception {

        assertThat(this.<List<Integer>>read(
                get(student, "/api/enrollments?page=0&studentId=" + otherStudentId), "$.items[*].id"))
                .containsExactly((int) enrollmentA);
        assertStatus(get(student, "/api/enrollments/" + enrollmentB), 403);

        for (String path : List.of("/api/users", "/api/students", "/api/offerings", "/api/batches")) {
            assertStatus(get(student, path + "?page=0"), 403);
            assertStatus(get(null, path + "?page=0"), 401);
        }
        assertStatus(get(teacher, "/api/users?page=0"), 403);
    }

    @Test
    void teachersAndStudentsCannotChangeCourses() throws Exception {

        String body = courseJson("X-" + key, "Changed");

        for (String token : new String[] { teacher, student }) {
            assertStatus(send(token, "POST", "/api/courses", body), 403);
            assertStatus(send(token, "PUT", "/api/courses/" + courseA, body), 403);
            assertStatus(send(token, "DELETE", "/api/courses/" + courseA, null), 403);
        }
        assertThat(this.<String>read(get(admin, "/api/courses/" + courseA), "$.name"))
                .isEqualTo("Algebra 100%");
    }

    // =========================
    // INPUT CHECKS
    // =========================

    @Test
    void wrongInputIsRefusedWithAReadableMessage() throws Exception {

        assertRefused("POST", "/api/courses", "{\"code\":\"C\",\"name\":\"C\",\"credits\":3}",
                "Department is required");
        assertRefused("POST", "/api/courses", """
                {"departmentId":%d,"code":"C","name":"C","credits":11}
                """.formatted(departmentId), "Credits must be between 1 and 10");
        assertRefused("PUT", "/api/courses/" + courseA, courseJson("x".repeat(21), "C"),
                "Subject code must be at most 20 characters");
        assertRefused("POST", "/api/departments", "{\"name\":\" \"}", "Department name is required");
        assertRefused("POST", "/api/students",
                "{\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"nope\"}",
                "Enter a full email address, like name@example.com");
        assertRefused("POST", "/api/users", "{\"password\":\"password123\"}", "Email is required");
        assertRefused("POST", "/api/users", """
                {"email":"n-%s@test.local","password":"%s"}
                """.formatted(key, "x".repeat(73)), "Password must be at most 72 characters");
    }

    @Test
    void duplicateDepartmentNameIsRefusedButSavingTheSameNameWorks() throws Exception {

        HttpResponse<String> duplicate = send(admin, "POST", "/api/departments",
                "{\"name\":\"dep " + key + "\"}");
        assertStatus(duplicate, 409);
        assertThat(this.<String>read(duplicate, "$.message"))
                .isEqualTo("A department with that name already exists");

        assertStatus(send(admin, "PUT", "/api/departments/" + departmentId,
                "{\"name\":\"DEP " + key + "\",\"description\":\"New\"}"), 200);
    }

    // =========================
    // HELPERS
    // =========================

    private HttpResponse<String> get(String token, String path) throws Exception {
        return send(token, "GET", path, null);
    }

    private int total(HttpResponse<String> response) {
        assertStatus(response, 200);
        return this.<Integer>read(response, "$.totalItems");
    }

    private void assertSorts(String path, String... columns) throws Exception {

        int all = total(get(admin, path + "?page=0"));

        for (String column : columns) {
            for (String dir : new String[] { "asc", "desc" }) {
                // Sorting must never drop rows, e.g. offerings without a teacher.
                assertThat(total(get(admin, path + "?page=0&sort=" + column + "&dir=" + dir)))
                        .isEqualTo(all);
            }
        }
    }

    private void assertRefused(String method, String path, String json, String message)
            throws Exception {

        HttpResponse<String> response = send(admin, method, path, json);
        assertStatus(response, 400);
        assertThat(this.<String>read(response, "$.message")).isEqualTo(message);
    }

    private String courseJson(String code, String name) {
        return """
                {"departmentId":%d,"code":"%s","name":"%s","credits":3}
                """.formatted(departmentId, code, name);
    }

    private long createCourse(String code, String name) throws Exception {
        return created(send(admin, "POST", "/api/courses", courseJson(code, name)));
    }

    private long createTeacher(String firstName, String prefix) throws Exception {

        HttpResponse<String> response = send(admin, "POST", "/api/users", """
                {"email":"%s%s@test.local","password":"password123","role":"TEACHER",
                 "firstName":"%s","lastName":"Perera"}
                """.formatted(prefix, key, firstName));
        assertStatus(response, 200);
        return this.<Integer>read(response, "$.teacherId");
    }

    private long enroll(Long student, long offering) throws Exception {
        return created(send(admin, "POST", "/api/enrollments",
                "{\"studentId\":" + student + ",\"offeringId\":" + offering + "}"));
    }
}
