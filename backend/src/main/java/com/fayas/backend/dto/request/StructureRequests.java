package com.fayas.backend.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class StructureRequests {

    private StructureRequests() {
    }

    public record TeacherUpdate(
            @NotBlank @Size(max = 100) String firstName,
            @Size(max = 100) String lastName,
            @Size(max = 20) String phone,
            Long departmentId,
            @Size(max = 100) String jobTitle) {
    }

    public record BatchRequest(
            @NotNull Long departmentId,
            @NotBlank @Size(max = 50) String name,
            LocalDate startDate,
            @Pattern(regexp = "ACTIVE|GRADUATED") String status) {
    }

    public record TermRequest(
            @NotBlank @Size(max = 100) String name,
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate) {
    }

    public record StudentBatchRequest(Long batchId) {
    }
}