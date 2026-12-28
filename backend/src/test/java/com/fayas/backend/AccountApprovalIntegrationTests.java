package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.service.EmailService;
import com.fayas.backend.service.GoogleTokenVerifier;

/**
 * Who gets in with Google: people whom the office added. Accounts that people made
 * themselves, when that was possible, wait for an administrator. Google itself is replaced by a fake.
 * Runs only when TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AccountApprovalIntegrationTests extends HttpTestSupport {

    private static final String PASSWORD = "Test-pass-123";

    @MockitoBean
    private GoogleTokenVerifier google;
    @MockitoBean
    private EmailService emails;
    @Autowired
    private PasswordEncoder passwordEncoder;

    private final String key = UUID.randomUUID().toString().substring(0, 8);
    private final String email = "new-" + key + "@test.local";
    private String admin;

    @BeforeEach
    void createAdmin() {
        admin = token(saveUser("admin-" + key + "@test.local", "ADMIN"));
        when(google.verify(anyString())).thenReturn(
                new GoogleTokenVerifier.GoogleProfile("sub-" + key, email, "Nimal", "Perera"));
    }

    @Test
    void strangerWithGoogleIsRefused() throws Exception {

        HttpResponse<String> response = googleLogin();

        assertStatus(response, 403);
        assertThat(response.body()).contains("not registered at the institute");
        assertThat(userRepository.findByEmail(email)).isEmpty();
        assertThat(studentRepository.existsByEmail(email)).isFalse();
        assertThat(accountMessages()).isEmpty();
    }

    @Test
    void waitingAccountFromBeforeStillNeedsApproval() throws Exception {

        saveWaiting(true);
        assertWaiting(googleLogin());
        assertThat(waiting()).containsExactly(email);

        // Not a student yet for the staff, in both kinds of list.
        assertThat(studentEmails("?page=0&search=" + key)).isEmpty();
        assertThat(this.<List<String>>read(send(admin, "GET", "/api/students", null), "$[*].email"))
                .doesNotContain(email);

        Long id = userRepository.findByEmail(email).orElseThrow().getId();
        assertStatus(send(admin, "POST", "/api/users/" + id + "/approve", null), 200);

        assertStatus(googleLogin(), 200);
        assertThat(waiting()).isEmpty();
        assertThat(studentEmails("?page=0&search=" + key)).containsExactly(email);
        verify(emails).sendApproved(email);
    }

    @Test
    void tokenOfWaitingAccountOpensNothing() throws Exception {

        saveWaiting(true);
        String token = token(userRepository.findByEmail(email).orElseThrow());

        for (String path : List.of("/api/auth/me", "/api/courses", "/api/students/me", "/api/notifications")) {
            assertStatus(send(token, "GET", path, null), 401);
        }
    }

    @Test
    void personAddedByTheOfficeGetsInAtOnce() throws Exception {

        assertStatus(send(admin, "POST", "/api/users", """
                {"firstName":"Sir","lastName":"T","email":"%s","password":"%s","role":"TEACHER"}
                """.formatted(email, PASSWORD)), 200);

        HttpResponse<String> in = googleLogin();
        assertStatus(in, 200);
        assertThat(this.<String>read(in, "$.role")).isEqualTo("TEACHER");
        assertThat(accountMessages()).isEmpty();

        // The password from the office still works.
        assertStatus(login(PASSWORD), 200);
    }

    @Test
    void studentWithoutAccountGetsTheAccountOfThatStudent() throws Exception {

        Student listed = new Student();
        listed.setFirstName("Listed");
        listed.setLastName("Student");
        listed.setEmail(email);
        Long id = studentRepository.save(listed).getId();

        HttpResponse<String> in = googleLogin();
        assertStatus(in, 200);

        HttpResponse<String> me = send(read(in, "$.token"), "GET", "/api/students/me", null);
        assertThat(this.<Integer>read(me, "$.id")).isEqualTo(id.intValue());
        assertThat(this.<String>read(me, "$.firstName")).isEqualTo("Listed");
    }

    @Test
    void passwordOfAStrangerStopsWorkingWhenTheOwnerComesWithGoogle() throws Exception {

        saveWaiting(false);
        assertWaiting(googleLogin());
        assertThat(accountMessages()).hasSize(1);

        Long id = userRepository.findByEmail(email).orElseThrow().getId();
        assertStatus(send(admin, "POST", "/api/users/" + id + "/approve", null), 200);

        assertStatus(login(PASSWORD), 401);
        assertStatus(googleLogin(), 200);
    }

    @Test
    void accountsFromBeforeKeepWorking() throws Exception {

        User old = saveUser(email, "STUDENT");
        old.setPasswordHash(passwordEncoder.encode(PASSWORD));
        userRepository.save(old);
        saveStudent(old);

        HttpResponse<String> in = login(PASSWORD);
        assertStatus(in, 200);
        assertStatus(send(null, "POST", "/api/auth/refresh",
                "{\"refreshToken\":\"" + read(in, "$.refreshToken") + "\"}"), 200);
        assertStatus(googleLogin(), 200);
    }

    @Test
    void onlyAnAdministratorDecides() throws Exception {

        saveWaiting(true);
        Long id = userRepository.findByEmail(email).orElseThrow().getId();
        String path = "/api/users/" + id + "/approve";

        assertStatus(send(null, "POST", path, null), 401);
        assertStatus(send(token(saveUser("t-" + key + "@test.local", "TEACHER")), "POST", path, null), 403);
        assertStatus(send(admin, "POST", "/api/users/999999999/approve", null), 404);
        assertStatus(send(admin, "GET", "/api/users?page=0&state=nonsense", null), 400);

        // Refusing removes the account for good.
        assertStatus(send(admin, "DELETE", "/api/users/" + id, null), 200);
        assertThat(userRepository.findByEmail(email)).isEmpty();
        assertStatus(googleLogin(), 403);
        assertThat(userRepository.findByEmail(email)).isEmpty();
    }

    // =========================
    // HELPERS
    // =========================

    private void assertWaiting(HttpResponse<String> response) {
        assertStatus(response, 403);
        assertThat(this.<String>read(response, "$.message")).isEqualTo("ACCOUNT_NOT_APPROVED");
        assertThat(response.body()).doesNotContain("oken");
    }

    private HttpResponse<String> googleLogin() throws Exception {
        return send(null, "POST", "/api/auth/google", "{\"idToken\":\"fake\"}");
    }

    private HttpResponse<String> login(String password) throws Exception {
        return send(null, "POST", "/api/auth/login", json(",\"password\":\"" + password + "\""));
    }

    // Someone who signed up when that was still possible.
    private void saveWaiting(boolean emailVerified) {
        User user = saveUser(email, "STUDENT");
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        user.setEmailVerified(emailVerified);
        user.setApproved(false);
        userRepository.save(user);
        saveStudent(user);
    }

    private String json(String more) {
        return "{\"email\":\"" + email + "\"" + more + "}";
    }

    private List<String> waiting() throws Exception {
        return read(send(admin, "GET", "/api/users?page=0&state=waiting&search=" + key, null), "$.items[*].email");
    }

    private List<String> studentEmails(String query) throws Exception {
        return read(send(admin, "GET", "/api/students" + query, null), "$.items[*].email");
    }

    // Every test has its own administrator, but they all hear about every account.
    private List<String> accountMessages() throws Exception {
        List<String> bodies = read(send(admin, "GET", "/api/notifications?limit=50", null),
                "$.items[?(@.type == 'ACCOUNT_WAITING')].body");
        return bodies.stream().filter(b -> b.contains(email)).toList();
    }
}
