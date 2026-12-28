package com.fayas.backend.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.fayas.backend.validation.Rules;

public record DepartmentRequest(
        @NotBlank(message = "Department name is required")
        @Size(max = 100, message = "Department name must be at most 100 characters")
        @Pattern(regexp = Rules.TITLE, message = "Department name" + Rules.TITLE_MESSAGE) String name,

        @Size(max = 5000, message = "Description must be at most 5000 characters") String description) {
}
