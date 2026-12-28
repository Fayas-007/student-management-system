package com.fayas.backend.validation;

import java.nio.charset.StandardCharsets;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** What every new password must be, whoever sets it. */
public final class PasswordRules {

    private PasswordRules() {
    }

    public static void check(String password, String email) {

        if (password == null || password.isBlank()) {
            throw badRequest("Enter a password");
        }
        if (password.length() < 8) {
            throw badRequest("Password must be at least 8 characters.");
        }
        // BCrypt fails above 72 bytes, and one letter can have more than one byte.
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw badRequest("Password is too long");
        }
        if (password.chars().distinct().count() < 4) {
            throw badRequest("This password is too easy to guess. Use more different characters.");
        }
        if (password.equalsIgnoreCase(email)) {
            throw badRequest("The password can't be the email address.");
        }
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
