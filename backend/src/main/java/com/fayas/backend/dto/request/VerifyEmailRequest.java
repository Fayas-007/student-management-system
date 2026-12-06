package com.fayas.backend.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record VerifyEmailRequest(
        @NotBlank @Email String email,
        @Pattern(regexp = "\\d{6}", message = "Code must be 6 digits") String code
) {}