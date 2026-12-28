package com.fayas.backend.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;

import com.fayas.backend.validation.Rules;

public record EmailRequest(@NotBlank(message = "Enter the email address")
        @Pattern(regexp = Rules.EMAIL, message = Rules.EMAIL_MESSAGE) String email) {}