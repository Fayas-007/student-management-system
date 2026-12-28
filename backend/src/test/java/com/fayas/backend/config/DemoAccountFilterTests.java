package com.fayas.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** The public demo accounts can look, but not change. Needs no database. */
class DemoAccountFilterTests {

    private final DemoAccountFilter filter =
            new DemoAccountFilter(List.of(" Admin@example.com", "student@example.com"));

    @AfterEach
    void signOut() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void aDemoAccountCanReadButNotChange() throws Exception {
        assertThat(status("admin@example.com", "GET", "/api/users")).isEqualTo(200);
        assertThat(status("admin@example.com", "DELETE", "/api/users/1")).isEqualTo(403);
        assertThat(status("student@example.com", "POST", "/api/auth/change-password")).isEqualTo(403);
    }

    @Test
    void aDemoAccountCanSignOutAndReadNotifications() throws Exception {
        assertThat(status("admin@example.com", "POST", "/api/auth/logout")).isEqualTo(200);
        assertThat(status("admin@example.com", "PUT", "/api/notifications/read-all")).isEqualTo(200);
    }

    @Test
    void otherAccountsAreNotLimited() throws Exception {
        assertThat(status("office@example.com", "DELETE", "/api/users/1")).isEqualTo(200);
        assertThat(status(null, "POST", "/api/auth/login")).isEqualTo(200);
    }

    private int status(String email, String method, String path) throws Exception {
        if (email == null) {
            SecurityContextHolder.clearContext();
        } else {
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(email, null, List.of()));
        }

        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest(method, path), response, new MockFilterChain());
        return response.getStatus();
    }
}
