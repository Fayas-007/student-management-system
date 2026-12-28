package com.fayas.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import com.fayas.backend.validation.Rules;

public record VerifyEmailRequest(
        @NotBlank(message = "Enter the email address")
        @Pattern(regexp = Rules.EMAIL, message = Rules.EMAIL_MESSAGE) String email,
        @NotBlank(message = "Enter the 6 digits from the email")
        @Pattern(regexp = "\\d{6}", message = "Code must be 6 digits") String code
) {}