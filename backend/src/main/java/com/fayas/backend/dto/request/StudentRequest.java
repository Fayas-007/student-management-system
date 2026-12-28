package com.fayas.backend.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.fayas.backend.validation.BirthDate;
import com.fayas.backend.validation.Rules;

public record StudentRequest(
        @NotBlank(message = "First name is required")
        @Size(max = 100, message = "First name must be at most 100 characters")
        @Pattern(regexp = Rules.PERSON_NAME, message = "First name" + Rules.PERSON_NAME_MESSAGE) String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 100, message = "Last name must be at most 100 characters")
        @Pattern(regexp = Rules.PERSON_NAME, message = "Last name" + Rules.PERSON_NAME_MESSAGE) String lastName,

        @NotBlank(message = "Email is required")
        @Pattern(regexp = Rules.EMAIL, message = Rules.EMAIL_MESSAGE)
        @Size(max = 150, message = "Email must be at most 150 characters") String email,

        @Size(max = 20, message = "Phone must be at most 20 characters")
        @Pattern(regexp = Rules.PHONE, message = Rules.PHONE_MESSAGE) String phone,

        @BirthDate LocalDate dateOfBirth,

        @Size(max = 1000, message = "Address must be at most 1000 characters") String address) {
}
