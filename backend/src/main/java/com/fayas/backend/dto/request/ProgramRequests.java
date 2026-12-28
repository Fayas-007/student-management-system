package com.fayas.backend.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class ProgramRequests {

    private ProgramRequests() {
    }

    public record ProgramRequest(
            @NotNull Long departmentId,
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 30) String level,
            @NotNull @Min(1) @Max(120) Integer durationMonths,
            @Size(max = 500) String description,
            @Pattern(regexp = "ACTIVE|ARCHIVED") String status) {
    }

    // core: true = every student takes it, false = elective. Not sent = core.
    public record AddCourseRequest(
            @NotNull Long courseId,
            @NotNull @Min(1) @Max(20) Integer semester,
            Boolean core) {
    }

    // core not sent = keep it.
    public record UpdateCourseRequest(
            @NotNull @Min(1) @Max(20) Integer semester,
            Boolean core) {
    }
}
