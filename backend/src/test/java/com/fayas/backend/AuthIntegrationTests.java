package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.Student;

/**
 * The first password from the office, and changing it.
 * Runs only when TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthIntegrationTests extends HttpTestSupport {

    private static final String FIRST = "First-pass-1";
    private static final String OWN = "My-own-pass-2";

    private final String key = UUID.randomUUID().toString().substring(0, 8);
    private final String email = "auth-" + key + "@test.local";
    private String admin;
    private long programId;

    @BeforeEach
    void createAdmin() throws Exception {
        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));
        programId = newProgram(admin, key);
    }

    @Test
    void nobodyCanSignUp() throws Exception {

        assertStatus(send(null, "POST", "/api/auth/register", """
                {"firstName":"A","lastName":"B","email":"%s","password":"%s"}
                """.formatted(email, FIRST)), 401);

        assertThat(userRepository.findByEmail(email)).isEmpty();
        assertThat(studentRepository.existsByEmail(email)).isFalse();
    }

    @Test
    void firstPasswordWorksAtOnceAndCanBeChanged() throws Exception {

        addStudent();
        HttpResponse<String> phone = login(FIRST);
        HttpResponse<String> laptop = login(FIRST);
        assertStatus(phone, 200);
        assertStatus(laptop, 200);

        // 400, because the frontend reads a 401 as an old login.
        assertStatus(change(read(laptop, "$.token"), "wrong", OWN), 400);
        assertStatus(change(read(laptop, "$.token"), FIRST, "short"), 400);
        assertStatus(change(read(laptop, "$.token"), FIRST, "\u0d85".repeat(40)), 400);
        assertStatus(change(null, FIRST, OWN), 401);
        assertStatus(login(FIRST), 200);

        HttpResponse<String> changed = change(read(laptop, "$.token"), FIRST, OWN);
        assertStatus(changed, 200);

        assertStatus(login(FIRST), 401);
        assertStatus(login(OWN), 200);
        // This device stays signed in, the other one has to sign in again.
        assertStatus(refresh(changed), 200);
        assertStatus(refresh(phone), 401);
    }

    @Test
    void officeCanGiveANewPassword() throws Exception {

        Long id = addStudent();
        assertStatus(send(admin, "PUT", "/api/users/" + id, person("Second-pass-3")), 200);

        assertStatus(login(FIRST), 401);
        assertStatus(login("Second-pass-3"), 200);
    }

    @Test
    void studentInTheListGetsAnAccount() throws Exception {

        Student listed = new Student();
        listed.setFirstName("Old");
        listed.setLastName("Name");
        listed.setEmail(email);
        listed.setPhone("0771234567");
        Long studentId = studentRepository.save(listed).getId();

        addStudent();

        HttpResponse<String> me = send(read(login(FIRST), "$.token"), "GET", "/api/students/me", null);
        assertThat(this.<Integer>read(me, "$.id")).isEqualTo(studentId.intValue());
        assertThat(this.<String>read(me, "$.firstName")).isEqualTo("Nimal");
        assertThat(this.<String>read(me, "$.phone")).isEqualTo("0771234567");
    }

    // =========================
    // HELPERS
    // =========================

    private Long addStudent() throws Exception {
        return created(send(admin, "POST", "/api/users", person(FIRST)));
    }

    private String person(String password) {
        return """
                {"firstName":"Nimal","lastName":"Perera","email":"%s","password":"%s","role":"STUDENT",
                 "programs":[{"programId":%d}]}
                """.formatted(email, password, programId);
    }

    private HttpResponse<String> login(String password) throws Exception {
        return send(null, "POST", "/api/auth/login",
                "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}");
    }

    private HttpResponse<String> change(String token, String current, String next) throws Exception {
        return send(token, "POST", "/api/auth/change-password",
                "{\"currentPassword\":\"" + current + "\",\"newPassword\":\"" + next + "\"}");
    }

    private HttpResponse<String> refresh(HttpResponse<String> login) throws Exception {
        return send(null, "POST", "/api/auth/refresh",
                "{\"refreshToken\":\"" + read(login, "$.refreshToken") + "\"}");
    }
}
