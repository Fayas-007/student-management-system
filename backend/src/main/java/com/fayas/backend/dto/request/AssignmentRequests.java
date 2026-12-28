package com.fayas.backend.dto.request;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AssignmentRequests {

    private AssignmentRequests() {
    }

    public record AssignmentCreate(
            @NotNull Long offeringId,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 10000) String description,
            @NotNull OffsetDateTime dueAt,
            @NotNull @DecimalMin("0.01") @Digits(integer = 4, fraction = 2) BigDecimal maxMarks,
            @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal weightPercent,
            boolean allowLate,
            @NotNull @Pattern(regexp = "DRAFT|PUBLISHED") String status) {
    }

    // An assignment cannot move to another offering, so there is no offeringId here.
    public record AssignmentUpdate(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 10000) String description,
            @NotNull OffsetDateTime dueAt,
            @NotNull @DecimalMin("0.01") @Digits(integer = 4, fraction = 2) BigDecimal maxMarks,
            @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal weightPercent,
            boolean allowLate,
            @NotNull @Pattern(regexp = "DRAFT|PUBLISHED|CLOSED") String status) {
    }

    // submittedAt is the version the teacher looked at. If the student submitted
    // again after that, the marks are refused.
    public record GradeRequest(
            @NotNull @DecimalMin("0") @Digits(integer = 4, fraction = 2) BigDecimal marks,
            @Size(max = 10000) String feedback,
            @NotNull OffsetDateTime submittedAt) {
    }
}
