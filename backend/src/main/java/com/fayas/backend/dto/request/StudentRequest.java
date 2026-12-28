package com.fayas.backend.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

public record StudentRequest(
        @NotBlank(message = "First name is required")
        @Size(max = 100, message = "First name must be at most 100 characters") String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 100, message = "Last name must be at most 100 characters") String lastName,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 150, message = "Email must be at most 150 characters") String email,

        @Size(max = 20, message = "Phone must be at most 20 characters") String phone,

        @Past(message = "Date of birth must be in the past") LocalDate dateOfBirth,

        @Size(max = 1000, message = "Address must be at most 1000 characters") String address) {
}
