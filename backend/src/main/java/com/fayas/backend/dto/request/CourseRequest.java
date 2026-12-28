package com.fayas.backend.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import com.fayas.backend.validation.Rules;

public record CourseRequest(
        @NotNull(message = "Department is required") Long departmentId,

        @NotBlank(message = "Course code is required")
        @Size(max = 20, message = "Course code must be at most 20 characters")
        @Pattern(regexp = Rules.CODE, message = "Course code" + Rules.CODE_MESSAGE) String code,

        @NotBlank(message = "Course name is required")
        @Size(max = 150, message = "Course name must be at most 150 characters")
        @Pattern(regexp = Rules.TITLE, message = "Course name" + Rules.TITLE_MESSAGE) String name,

        @Size(max = 5000, message = "Description must be at most 5000 characters") String description,

        @NotNull(message = "Credits are required")
        @Min(value = 1, message = "Credits must be between 1 and 10")
        @Max(value = 10, message = "Credits must be between 1 and 10") Integer credits) {
}
