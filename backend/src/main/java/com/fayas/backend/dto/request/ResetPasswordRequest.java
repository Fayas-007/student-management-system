package com.fayas.backend.dto.request;

import java.nio.charset.StandardCharsets;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank @Email String email,
        @Pattern(regexp = "\\d{6}", message = "Code must be 6 digits") String code,
        @NotBlank
        @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters")
        String newPassword
) {

    // BCrypt fails above 72 bytes, and one letter can have more than one byte.
    @AssertTrue(message = "Password is too long")
    public boolean isPasswordShortEnough() {
        return newPassword == null || newPassword.getBytes(StandardCharsets.UTF_8).length <= 72;
    }
}
