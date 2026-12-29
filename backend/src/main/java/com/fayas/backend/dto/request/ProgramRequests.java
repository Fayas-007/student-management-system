package com.fayas.backend.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import com.fayas.backend.validation.Rules;

public final class ProgramRequests {

    private ProgramRequests() {
    }

    public record ProgramRequest(
            @NotNull(message = "Choose a department") Long departmentId,
            @NotBlank(message = "Enter a code")
            @Size(max = 20, message = "Code must be at most 20 characters")
            @Pattern(regexp = Rules.CODE, message = "Code" + Rules.CODE_MESSAGE) String code,
            @NotBlank(message = "Enter a name")
            @Size(max = 150, message = "Name must be at most 150 characters")
            @Pattern(regexp = Rules.TITLE, message = "Name" + Rules.TITLE_MESSAGE) String name,
            // The title, one of validation/Titles.
            @NotBlank(message = "Choose a title") String level,
            @NotNull(message = "Enter the length in months")
            @Min(value = 1, message = "The length must be from 1 to 120 months")
            @Max(value = 120, message = "The length must be from 1 to 120 months") Integer durationMonths,
            @Size(max = 500, message = "Description must be at most 500 characters") String description,
            @Pattern(regexp = "ACTIVE|ARCHIVED", message = "Choose a status from the list") String status) {
    }

    // core: true = every student takes it, false = elective. Not sent = core.
    public record AddCourseRequest(
            @NotNull(message = "Choose a subject") Long courseId,
            @NotNull(message = "Enter the semester")
            @Min(value = 1, message = "Semester must be from 1 to 20")
            @Max(value = 20, message = "Semester must be from 1 to 20") Integer semester,
            Boolean core) {
    }

    // core not sent = keep it.
    public record UpdateCourseRequest(
            @NotNull(message = "Enter the semester")
            @Min(value = 1, message = "Semester must be from 1 to 20")
            @Max(value = 20, message = "Semester must be from 1 to 20") Integer semester,
            Boolean core) {
    }
}
