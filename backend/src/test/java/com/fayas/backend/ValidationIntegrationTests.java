package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.User;

/**
 * Wrong input is refused with a message that a person can understand.
 * Runs only when TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ValidationIntegrationTests extends HttpTestSupport {

    private String key;
    private String admin;
    private long departmentId;
    private long programId;
    private long termId;
    private long courseId;

    @BeforeEach
    void setUp() throws Exception {

        key = UUID.randomUUID().toString().substring(0, 8);
        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));
        departmentId = created(send(admin, "POST", "/api/departments", "{\"name\":\"Dep " + key + "\"}"));
        programId = newProgram(admin, key);
        termId = created(term("One", "2026-07-01", "2026-12-31"));
        courseId = created(send(admin, "POST", "/api/courses", """
                {"departmentId":%d,"code":"V-%s","name":"Course","credits":3}
                """.formatted(departmentId, key)));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            phone       | "abc"         | phone number
            phone       | "12"          | phone number
            dateOfBirth | "1700-01-01"  | date of birth
            dateOfBirth | "2004-02-31"  | Date of birth has the wrong format
            firstName   | "12345"       | First name can only have letters
            firstName   | "  "          | First name is required
            email       | "a@b"         | full email address
            password    | "aaaaaaaaa"   | too easy to guess
            """)
    void aWrongValueOfAUserIsRefused(String field, String value, String message) throws Exception {
        refused(send(admin, "POST", "/api/users", user(field, value)), 400, message);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            phone     | "+94 77 123 4567"
            phone     | "(081) 222-3344"
            firstName | "O'Brien-Silva Jr."
            firstName | "\\u0D9A\\u0DB8\\u0DBD\\u0DCA"
            """)
    void goodValuesOfAUserAreAccepted(String field, String value) throws Exception {
        assertStatus(send(admin, "POST", "/api/users", user(field, value)), 200);
    }

    @Test
    void aStudentWhoIsTooYoungIsRefused() throws Exception {

        refused(send(admin, "POST", "/api/users",
                user("dateOfBirth", "\"" + LocalDate.now().minusYears(14).plusDays(1) + "\"")), 400, "14 to 100");
        assertStatus(send(admin, "POST", "/api/users",
                user("dateOfBirth", "\"" + LocalDate.now().minusYears(15) + "\"")), 200);
    }

    @Test
    void detailsOfAStudentCanBeCleared() throws Exception {

        String email = "clear-" + key + "@test.local";
        long id = created(send(admin, "POST", "/api/users", """
                {"role":"STUDENT","email":"%s","password":"Test-pass-123","firstName":"Nila","lastName":"Perera",
                 "phone":"0771234567","dateOfBirth":"2004-01-09","address":"Kandy",
                 "programs":[{"programId":%d}]}
                """.formatted(email, programId)));

        // Not sent: everything stays.
        HttpResponse<String> kept = send(admin, "PUT", "/api/users/" + id,
                "{\"role\":\"STUDENT\",\"email\":\"" + email + "\"}");
        assertStatus(kept, 200);
        assertThat(this.<String>read(kept, "$.dateOfBirth")).isEqualTo("2004-01-09");

        HttpResponse<String> cleared = send(admin, "PUT", "/api/users/" + id,
                "{\"role\":\"STUDENT\",\"email\":\"" + email
                        + "\",\"phone\":\"\",\"dateOfBirth\":null,\"address\":\"\"}");
        assertStatus(cleared, 200);
        assertThat(this.<String>read(cleared, "$.phone")).isNull();
        assertThat(this.<String>read(cleared, "$.dateOfBirth")).isNull();
        assertThat(this.<String>read(cleared, "$.address")).isNull();
        assertThat(this.<String>read(cleared, "$.firstName")).isEqualTo("Nila");
    }

    @Test
    void aTermWithAWrongYearIsRefused() throws Exception {

        refused(term("Long", "2026-07-01", "2036-12-31"), 400, "at most one year");
        refused(term("Old", "0206-07-01", "2026-12-31"), 400, "Check the year");
    }

    @Test
    void anOfferingStaysInsideItsTerm() throws Exception {
        refused(offering("\"startDate\":\"2026-07-01\",\"endDate\":\"2027-01-15\""), 400, "inside the term");
        assertStatus(offering("\"startDate\":\"2026-08-01\",\"endDate\":\"2026-11-30\""), 200);
    }

    @Test
    void anOfferingCannotHaveFewerPlacesThanStudents() throws Exception {

        long offeringId = created(offering("\"capacity\":5"));

        for (int i = 0; i < 2; i++) {
            Long studentId = saveStudent(saveUser("s" + i + "-" + key + "@test.local", "STUDENT"));
            created(enroll(studentId, offeringId, "null"));
        }

        refused(send(admin, "PUT", "/api/offerings/" + offeringId, """
                {"courseId":%d,"termId":%d,"capacity":1}
                """.formatted(courseId, termId)), 409, "already has 2 students");
        assertStatus(send(admin, "PUT", "/api/offerings/" + offeringId, """
                {"courseId":%d,"termId":%d,"capacity":2}
                """.formatted(courseId, termId)), 200);
    }

    @Test
    void onlyGradesOfTheScaleAreAccepted() throws Exception {

        User student = saveUser("g-" + key + "@test.local", "STUDENT");
        Long studentId = saveStudent(student);
        long offeringId = created(offering("\"capacity\":5"));

        refused(enroll(studentId, offeringId, "\"ZZ\""), 400, "grade scale");
        HttpResponse<String> saved = enroll(studentId, offeringId, "\"b+\"");
        assertStatus(saved, 200);
        assertThat(this.<String>read(saved, "$.grade")).isEqualTo("B+");
    }

    @Test
    void aWholeNumberIsNotCut() throws Exception {
        refused(send(admin, "POST", "/api/courses", """
                {"departmentId":%d,"code":"W-%s","name":"Course","credits":2.5}
                """.formatted(departmentId, key)), 400, "Credits has the wrong format");
    }

    private String user(String field, String value) {

        String json = """
                {"role":"STUDENT","email":"%s@test.local","password":"Test-pass-123",
                 "firstName":"Nila","lastName":"Perera","programs":[{"programId":%d}]}
                """.formatted(UUID.randomUUID().toString().substring(0, 8), programId);

        String line = "\"" + field + "\":" + value;
        String replaced = json.replaceFirst("\"" + field + "\":\"[^\"]*\"",
                java.util.regex.Matcher.quoteReplacement(line));

        return replaced.equals(json) ? json.replaceFirst("\\{", "{"
                + java.util.regex.Matcher.quoteReplacement(line) + ",") : replaced;
    }

    private HttpResponse<String> term(String name, String start, String end) throws Exception {
        return send(admin, "POST", "/api/terms", """
                {"name":"%s %s","startDate":"%s","endDate":"%s"}
                """.formatted(name, key, start, end));
    }

    private HttpResponse<String> offering(String more) throws Exception {
        return send(admin, "POST", "/api/offerings", """
                {"courseId":%d,"termId":%d,%s}
                """.formatted(courseId, termId, more));
    }

    private HttpResponse<String> enroll(Long studentId, long offeringId, String grade) throws Exception {
        return send(admin, "POST", "/api/enrollments", """
                {"studentId":%d,"offeringId":%d,"grade":%s}
                """.formatted(studentId, offeringId, grade));
    }

    private void refused(HttpResponse<String> response, int status, String message) {
        assertStatus(response, status);
        assertThat(this.<String>read(response, "$.message")).contains(message);
    }
}
