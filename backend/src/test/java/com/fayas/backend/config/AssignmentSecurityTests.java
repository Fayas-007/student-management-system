package com.fayas.backend.config;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.fayas.backend.controller.AssignmentController;
import com.fayas.backend.controller.SubmissionController;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.UserRepository;
import com.fayas.backend.service.AssignmentService;
import com.fayas.backend.service.JwtService;
import com.fayas.backend.service.SubmissionService;

import jakarta.servlet.Filter;

/** The URL rules for assignments and submissions in SecurityConfig. Never opens the database. */
@WebMvcTest({ AssignmentController.class, SubmissionController.class })
@EnableWebSecurity
@Import({ SecurityConfig.class, JwtAuthenticationFilter.class })
class AssignmentSecurityTests {

    @Autowired WebApplicationContext context;

    @MockitoBean AssignmentService service;
    @MockitoBean SubmissionService submissionService;
    @MockitoBean JwtService jwtService;
    @MockitoBean UserRepository users;

    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean("springSecurityFilterChain", Filter.class))
                .build();
    }

    @ParameterizedTest
    @CsvSource({
            "GET,    /api/assignments,               200, 200, 200",
            "GET,    /api/assignments/1,             200, 200, 200",
            "GET,    /api/assignments/1/submissions, 200, 200, 403",
            "POST,   /api/assignments,               200, 200, 403",
            "PUT,    /api/assignments/1,             200, 200, 403",
            "DELETE, /api/assignments/1,             200, 200, 403",
            "POST,   /api/assignments/1/files,       200, 200, 403",
            "DELETE, /api/assignments/1/files/2,     200, 200, 403",
            "PUT,    /api/submissions/1/grade,       200, 200, 403",
            "PUT,    /api/assignments/1/submission,  403, 403, 200",
    })
    void eachRoleReachesOnlyItsOwnUrls(
            String method, String url, int admin, int teacher, int student) throws Exception {

        call(method, url, "ADMIN", admin);
        call(method, url, "TEACHER", teacher);
        call(method, url, "STUDENT", student);
    }

    @Test
    void notLoggedInIs401() throws Exception {
        mvc.perform(request(HttpMethod.GET, "/api/assignments"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void badInputIs400() throws Exception {
        login("TEACHER");
        mvc.perform(request(HttpMethod.POST, "/api/assignments")
                .header("Authorization", "Bearer t")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\" \",\"maxMarks\":0,\"allowLate\":false}"))
                .andExpect(status().isBadRequest());
    }

    private void call(String method, String url, String role, int expected) throws Exception {
        login(role);

        boolean isUpload = url.endsWith("/files") || url.endsWith("/submission");

        AbstractMockHttpServletRequestBuilder<?> request = isUpload
                ? multipart(HttpMethod.valueOf(method), url)
                        .file(new MockMultipartFile("file", "a.txt", "text/plain", new byte[] { 1 }))
                        .param("textAnswer", "x")
                // Has the fields of all JSON bodies; unknown ones are ignored.
                : request(HttpMethod.valueOf(method), url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"offeringId":1,"title":"Essay","dueAt":"2030-01-01T00:00:00Z",
                                 "maxMarks":10,"allowLate":false,"status":"DRAFT",
                                 "marks":5,"submittedAt":"2030-01-01T00:00:00Z"}""");

        mvc.perform(request.header("Authorization", "Bearer t"))
                .andExpect(status().is(expected));
    }

    private void login(String role) {
        User user = new User();
        user.setEmail("someone@test");
        user.setRole(role);
        when(jwtService.isTokenValid(anyString())).thenReturn(true);
        when(jwtService.extractEmail(anyString())).thenReturn("someone@test");
        when(users.findByEmail("someone@test")).thenReturn(Optional.of(user));
    }
}
