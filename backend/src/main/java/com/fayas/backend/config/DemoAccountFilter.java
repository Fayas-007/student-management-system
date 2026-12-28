package com.fayas.backend.config;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Keeps the public demo accounts read-only. Everybody knows their password, so without this
 * one visitor could change the password or delete the data for all others.
 * The accounts are listed in DEMO_ACCOUNTS. When it is empty, this filter does nothing.
 */
@Component
public class DemoAccountFilter extends OncePerRequestFilter {

    private static final Set<String> READING = Set.of(
            HttpMethod.GET.name(), HttpMethod.HEAD.name(), HttpMethod.OPTIONS.name());

    private final Set<String> demoAccounts;

    public DemoAccountFilter(@Value("${app.demo.accounts:}") List<String> accounts) {
        this.demoAccounts = accounts.stream()
                .map(email -> email.trim().toLowerCase(Locale.ROOT))
                .filter(email -> !email.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        if (READING.contains(request.getMethod()) || !isDemoAccount() || isAllowed(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(
                "{\"status\":403,\"error\":\"Forbidden\","
                        + "\"message\":\"This is a demo account. You can look at everything, "
                        + "but changes are not saved.\"}");
    }

    private boolean isDemoAccount() {
        Authentication user = SecurityContextHolder.getContext().getAuthentication();
        return user != null && demoAccounts.contains(user.getName().toLowerCase(Locale.ROOT));
    }

    // Signing in and out must work, and reading a notification changes nothing that matters.
    private boolean isAllowed(HttpServletRequest request) {
        String path = request.getRequestURI();

        return path.equals("/api/auth/login")
                || path.equals("/api/auth/google")
                || path.equals("/api/auth/refresh")
                || path.equals("/api/auth/logout")
                || path.startsWith("/api/notifications/");
    }
}
