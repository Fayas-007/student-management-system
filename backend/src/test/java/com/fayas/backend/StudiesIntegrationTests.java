package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.Year;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.User;

/**
 * The programs that a student follows now, and past studies, over real HTTP against the
 * local database in TEST_DB_URL. Skipped without it.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StudiesIntegrationTests extends HttpTestSupport {

    private String key;
    private String email;
    private String admin;
    private long departmentId;
    private long hnd;
    private long degree;
    private long master;
    private long hndBatch;
    private long degreeBatch;

    @BeforeEach
    void setUp() throws Exception {

        key = UUID.randomUUID().toString().substring(0, 8);
        email = "studies-" + key + "@test.local";
        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));
        departmentId = created(send(admin, "POST", "/api/departments", "{\"name\":\"Dep " + key + "\"}"));
        hnd = created(program("H", "HND"));
        degree = created(program("B", "Bachelor's Honours Degree"));
        master = created(program("M", "Master's Degree"));
        hndBatch = batch("H1", hnd);
        degreeBatch = batch("B1", degree);
    }

    // =========================
    // TITLES
    // =========================

    @Test
    void aProgramNeedsATitleFromTheList() throws Exception {

        refused(program("X", "Wizard"), 400, "Choose a title from the list");
        refused(program("X", ""), 400, "Choose a title");
        refused(program("X", "GCE A/L"), 400, "Choose a title from the list");
        assertStatus(program("X", "Doctorate"), 200);
    }

    // =========================
    // PROGRAMS OF A STUDENT
    // =========================

    @Test
    void aStudentFollowsOneOrTwoPrograms() throws Exception {

        refused(add("\"phone\":\"\""), 400, "Choose the program that the student follows");
        refused(add("\"programs\":[]"), 400, "Choose the program that the student follows");
        refused(add(programs(hnd, null, degree, null, master, null)), 400, "at most two programs");
        refused(add(programs(hnd, null, hnd, null)), 400, "two different programs");
        refused(add(programs(hnd, degreeBatch)), 400, "does not belong to");
        refused(add(programs(999999999L, null)), 400, "Program not found");
        assertThat(userRepository.findByEmail(email)).isEmpty();

        long student = student(add(programs(hnd, hndBatch, degree, null)));

        HttpResponse<String> saved = get(student);
        assertThat(this.<List<Integer>>read(saved, "$.programs[*].programId"))
                .containsExactly((int) hnd, (int) degree);
        assertThat(this.<String>read(saved, "$.programs[1].title")).isEqualTo("Bachelor's Honours Degree");
        assertThat(this.<Integer>read(saved, "$.batchId")).isEqualTo((int) hndBatch);
        assertThat(this.<Integer>read(saved, "$.programs[1].batchId")).isNull();
    }

    @Test
    void editingKeepsWhatWasNotSentAndChangesWhatWas() throws Exception {

        long student = student(add(programs(hnd, hndBatch) + ",\"pastStudies\":["
                + past("Diploma", 2020) + "," + past("GCE A/L", 2018) + "]"));

        assertStatus(edit("\"phone\":\"0771234567\""), 200);
        assertThat(this.<Integer>read(get(student), "$.programs[0].batchId")).isEqualTo((int) hndBatch);
        assertThat(this.<List<String>>read(get(student), "$.pastStudies[*].title"))
                .containsExactly("Diploma", "GCE A/L");

        refused(edit("\"programs\":[]"), 400, "Choose the program");

        assertStatus(edit(programs(degree, degreeBatch) + ",\"pastStudies\":[]"), 200);
        HttpResponse<String> changed = get(student);
        assertThat(this.<List<Integer>>read(changed, "$.programs[*].programId")).containsExactly((int) degree);
        assertThat(this.<Integer>read(changed, "$.batchId")).isEqualTo((int) degreeBatch);
        assertThat(this.<Integer>read(changed, "$.pastStudies.length()")).isZero();
    }

    @Test
    void theStudentReadsTheOwnStudies() throws Exception {

        add(programs(hnd, null) + ",\"pastStudies\":[" + past("Certificate", 2021) + "]");
        User user = userRepository.findByEmail(email).orElseThrow();

        HttpResponse<String> me = send(token(user), "GET", "/api/students/me", null);
        assertStatus(me, 200);
        assertThat(this.<String>read(me, "$.programs[0].programName")).isEqualTo("Program H");
        assertThat(this.<String>read(me, "$.pastStudies[0].title")).isEqualTo("Certificate");
    }

    // =========================
    // PAST STUDIES
    // =========================

    @Test
    void pastStudiesAreChecked() throws Exception {

        String now = programs(hnd, null) + ",\"pastStudies\":[";

        refused(add(now + past("Wizard", 2020) + "]"), 400, "Choose a title from the list");
        refused(add(now + past("Diploma", 1890) + "]"), 400, "Check the year");
        refused(add(now + past("Diploma", Year.now().getValue() + 1) + "]"), 400, "in the future");
        refused(add(now + "{\"title\":\"Diploma\",\"name\":\" \"}]"), 400, "what the past study was about");
        assertStatus(add(now + "{\"title\":\"Diploma\",\"name\":\"Design\"}]"), 200);
    }

    // =========================
    // BATCHES
    // =========================

    @Test
    void theBatchPageMovesAStudentAndRemovingKeepsTheProgram() throws Exception {

        long student = student(add(programs(hnd, null)));

        assertStatus(toBatch(hndBatch, student), 200);
        assertThat(this.<Integer>read(get(student), "$.programs[0].batchId")).isEqualTo((int) hndBatch);

        // One program: the student changes to the program of the new batch.
        assertStatus(toBatch(degreeBatch, student), 200);
        assertThat(this.<List<Integer>>read(get(student), "$.programs[*].programId")).containsExactly((int) degree);
        assertThat(count(hndBatch)).isZero();

        assertStatus(send(admin, "DELETE", "/api/batches/" + degreeBatch + "/students/" + student, null), 200);
        HttpResponse<String> left = get(student);
        assertThat(this.<List<Integer>>read(left, "$.programs[*].programId")).containsExactly((int) degree);
        assertThat(this.<Integer>read(left, "$.batchId")).isNull();
    }

    @Test
    void aStudentWithTwoProgramsIsInBothBatchesButNotInAThird() throws Exception {

        long student = student(add(programs(hnd, hndBatch, degree, null)));
        long masterBatch = batch("M1", master);

        assertStatus(toBatch(degreeBatch, student), 200);
        assertThat(count(hndBatch)).isEqualTo(1);
        assertThat(count(degreeBatch)).isEqualTo(1);

        refused(toBatch(masterBatch, student), 409, "follows two other programs");
        assertThat(found("batchId=" + degreeBatch)).contains(email);
        assertThat(found("programId=" + hnd)).contains(email);
        assertThat(found("programId=" + master)).doesNotContain(email);
    }

    @Test
    void aGraduatedBatchIsAFinishedProgram() throws Exception {

        long student = student(add(programs(hnd, hndBatch)));

        assertStatus(send(admin, "PUT", "/api/batches/" + hndBatch,
                "{\"programId\":" + hnd + ",\"name\":\"H1\",\"status\":\"GRADUATED\"}"), 200);
        assertThat(this.<Boolean>read(get(student), "$.programs[0].finished")).isTrue();

        // Finished programs do not count, and stay.
        assertStatus(edit(programs(degree, degreeBatch, master, null)), 200);
        HttpResponse<String> next = get(student);
        assertThat(this.<Integer>read(next, "$.programs.length()")).isEqualTo(3);
        assertThat(this.<Integer>read(next, "$.batchId")).isEqualTo((int) degreeBatch);

        refused(edit(programs(hnd, null)), 409, "already finished");
        assertStatus(edit("\"programs\":[]"), 200);
        assertThat(this.<Integer>read(get(student), "$.programs.length()")).isEqualTo(1);
    }

    @Test
    void theStudentsFollowTheProgramOfTheirBatch() throws Exception {

        long student = student(add(programs(hnd, hndBatch)));

        assertStatus(send(admin, "PUT", "/api/batches/" + hndBatch,
                "{\"programId\":" + master + ",\"name\":\"H1\"}"), 200);
        assertThat(this.<List<Integer>>read(get(student), "$.programs[*].programId")).containsExactly((int) master);

        // In both programs already: the batch cannot change to the other one.
        assertStatus(edit(programs(master, hndBatch, degree, null)), 200);
        refused(send(admin, "PUT", "/api/batches/" + hndBatch,
                "{\"programId\":" + degree + ",\"name\":\"H1\"}"), 409, "already follows that program");

        assertStatus(send(admin, "DELETE", "/api/batches/" + hndBatch, null), 200);
        assertThat(this.<Integer>read(get(student), "$.programs[0].batchId")).isNull();
        refused(send(admin, "DELETE", "/api/programs/" + master, null), 409, "Students follow this program");
    }

    @Test
    void studentsWithoutAProgramAreCounted() throws Exception {

        int before = read(send(admin, "GET", "/api/stats", null), "$.studentsWithoutProgram");
        User user = saveUser(email, "STUDENT");
        saveStudent(user);

        assertThat(this.<Integer>read(send(admin, "GET", "/api/stats", null), "$.studentsWithoutProgram"))
                .isEqualTo(before + 1);
        assertThat(found("noProgram=true")).contains(email);

        assertStatus(send(admin, "PUT", "/api/users/" + user.getId(), body(programs(hnd, null))), 200);
        assertThat(found("noProgram=true")).doesNotContain(email);
        assertThat(found("noBatch=true")).contains(email);

        // The account and its studies go together.
        assertStatus(send(admin, "DELETE", "/api/users/" + user.getId(), null), 200);
    }

    // ---------- helpers ----------

    private HttpResponse<String> program(String code, String title) throws Exception {
        return send(admin, "POST", "/api/programs", """
                {"departmentId":%d,"code":"%s-%s","name":"Program %s","level":"%s","durationMonths":24}
                """.formatted(departmentId, code, key, code, title));
    }

    private long batch(String name, long program) throws Exception {
        return created(send(admin, "POST", "/api/batches",
                "{\"programId\":" + program + ",\"name\":\"" + name + "\"}"));
    }

    // program, batch, program, batch, ...
    private static String programs(Object... ids) {
        StringBuilder json = new StringBuilder("\"programs\":[");
        for (int i = 0; i < ids.length; i += 2) {
            json.append(i == 0 ? "" : ",")
                    .append("{\"programId\":").append(ids[i]).append(",\"batchId\":").append(ids[i + 1]).append("}");
        }
        return json.append("]").toString();
    }

    private static String past(String title, int year) {
        return "{\"title\":\"%s\",\"name\":\"Design\",\"institute\":\"City College\",\"finishedYear\":%d}"
                .formatted(title, year);
    }

    private String body(String more) {
        return "{\"role\":\"STUDENT\",\"email\":\"%s\",\"firstName\":\"Nila\",\"lastName\":\"Perera\",%s}"
                .formatted(email, more);
    }

    private HttpResponse<String> add(String more) throws Exception {
        return send(admin, "POST", "/api/users", body("\"password\":\"Test-pass-123\"," + more));
    }

    private HttpResponse<String> edit(String more) throws Exception {
        return send(admin, "PUT", "/api/users/" + userRepository.findByEmail(email).orElseThrow().getId(), body(more));
    }

    private long student(HttpResponse<String> user) {
        assertStatus(user, 200);
        return this.<Integer>read(user, "$.studentId");
    }

    private HttpResponse<String> get(long student) throws Exception {
        HttpResponse<String> response = send(admin, "GET", "/api/students/" + student, null);
        assertStatus(response, 200);
        return response;
    }

    private HttpResponse<String> toBatch(long batch, long student) throws Exception {
        return send(admin, "PUT", "/api/batches/" + batch + "/students", "{\"studentIds\":[" + student + "]}");
    }

    private int count(long batch) throws Exception {
        return read(send(admin, "GET", "/api/batches/" + batch + "/students", null), "$.length()");
    }

    private List<String> found(String filter) throws Exception {
        return read(send(admin, "GET", "/api/students?page=0&size=100&search=" + email + "&" + filter, null),
                "$.items[*].email");
    }

    private void refused(HttpResponse<String> response, int status, String message) {
        assertStatus(response, status);
        assertThat(this.<String>read(response, "$.message")).contains(message);
    }
}
