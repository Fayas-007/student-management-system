package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.UserRepository;
import com.fayas.backend.service.JwtService;
import com.jayway.jsonpath.JsonPath;

/** Real HTTP calls against the local database in TEST_DB_URL. */
abstract class HttpTestSupport {

    @DynamicPropertySource
    static void testDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> System.getenv("TEST_DB_URL"));
        registry.add("spring.datasource.username",
                () -> System.getenv().getOrDefault("TEST_DB_USERNAME", "postgres"));
        registry.add("spring.datasource.password",
                () -> System.getenv().getOrDefault("TEST_DB_PASSWORD", ""));
        registry.add("spring.mail.username", () -> "");
        registry.add("JWT_SECRET", () -> "test-only-secret-test-only-secret-test-only");
    }

    @Value("${local.server.port}")
    private int port;

    @Autowired
    protected JwtService jwtService;
    @Autowired
    protected UserRepository userRepository;
    @Autowired
    protected StudentRepository studentRepository;

    private final HttpClient http = HttpClient.newHttpClient();

    protected long created(HttpResponse<String> response) {
        assertStatus(response, 200);
        return this.<Integer>read(response, "$.id");
    }

    protected void assertStatus(HttpResponse<String> response, int status) {
        assertThat(response.statusCode()).as(response.uri() + " " + response.body()).isEqualTo(status);
    }

    protected <T> T read(HttpResponse<String> response, String path) {
        return JsonPath.read(response.body(), path);
    }

    protected HttpResponse<String> send(String token, String method, String path, String json)
            throws Exception {

        HttpRequest.Builder request = HttpRequest
                .newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .method(method, json == null
                        ? HttpRequest.BodyPublishers.noBody()
                        : HttpRequest.BodyPublishers.ofString(json));

        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }

        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    protected String token(User user) {
        return jwtService.generateToken(user.getEmail());
    }

    protected User saveUser(String email, String role) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash("not-a-real-hash");
        u.setRole(role);
        u.setEmailVerified(true);
        return userRepository.save(u);
    }

    // A program to choose for a new student.
    protected long newProgram(String admin, String key) throws Exception {

        long department = created(send(admin, "POST", "/api/departments",
                "{\"name\":\"Studies " + key + "\"}"));

        return created(send(admin, "POST", "/api/programs", """
                {"departmentId":%d,"code":"S-%s","name":"HND in Computing","level":"HND","durationMonths":24}
                """.formatted(department, key)));
    }

    protected Long saveStudent(User user) {
        Student s = new Student();
        s.setUser(user);
        s.setFirstName("Test");
        s.setLastName("Student");
        s.setEmail(user.getEmail());
        return studentRepository.save(s).getId();
    }
}
