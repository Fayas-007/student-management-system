package com.fayas.backend.dto.request;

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
) {}