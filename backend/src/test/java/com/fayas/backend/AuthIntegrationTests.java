package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

import com.fayas.backend.entity.Student;

/**
 * Sign-up that must be refused.
 * Runs only when TEST_DB_URL points at an empty local database.
 */
@EnabledIfEnvironmentVariable(
        named = "TEST_DB_URL",
        matches = "jdbc:postgresql://(localhost|127\\.0\\.0\\.1)(:\\d+)?/\\w+")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthIntegrationTests extends HttpTestSupport {

    private final String email = "auth-" + UUID.randomUUID().toString().substring(0, 8) + "@test.local";

    @Test
    void refusedSignUpLeavesNoHalfMadeAccount() throws Exception {

        Student student = new Student();
        student.setFirstName("Already");
        student.setLastName("Listed");
        student.setEmail(email);
        studentRepository.save(student);

        HttpResponse<String> response = register("Test-pass-123");

        assertStatus(response, 409);
        assertThat(response.body()).contains("contact the administrator");
        assertThat(userRepository.findByEmail(email)).isEmpty();
    }

    @Test
    void passwordThatBcryptCannotReadIs400() throws Exception {

        // 40 letters, 120 bytes.
        HttpResponse<String> response = register("\u0d85".repeat(40));

        assertStatus(response, 400);
        assertThat(response.body()).contains("Password is too long");
        assertThat(userRepository.findByEmail(email)).isEmpty();
    }

    private HttpResponse<String> register(String password) throws Exception {
        return send(null, "POST", "/api/auth/register", """
                {"firstName":"A","lastName":"B","email":"%s","password":"%s"}
                """.formatted(email, password));
    }
}
