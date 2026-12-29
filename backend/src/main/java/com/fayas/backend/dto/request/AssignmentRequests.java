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

import com.fayas.backend.validation.Rules;

public final class AssignmentRequests {

    private AssignmentRequests() {
    }

    public record AssignmentCreate(
            @NotNull(message = "Choose a subject") Long offeringId,
            @NotBlank(message = "Enter a title") @Size(max = 200, message = "Title must be at most 200 characters")
            @Pattern(regexp = Rules.TITLE, message = "Title" + Rules.TITLE_MESSAGE) String title,
            @Size(max = 10000, message = "Instructions must be at most 10000 characters") String description,
            @NotNull(message = "Enter the due date") OffsetDateTime dueAt,
            @NotNull(message = "Enter the highest marks")
            @DecimalMin(value = "0.01", message = "Highest marks must be more than 0")
            @Digits(integer = 4, fraction = 2, message = "Highest marks can be at most 9999.99, with 2 decimals") BigDecimal maxMarks,
            @DecimalMin(value = "0", message = "Weight must be from 0 to 100")
            @DecimalMax(value = "100", message = "Weight must be from 0 to 100")
            @Digits(integer = 3, fraction = 2, message = "Weight can have at most 2 decimals") BigDecimal weightPercent,
            boolean allowLate,
            @NotNull(message = "Choose a status")
            @Pattern(regexp = "DRAFT|PUBLISHED", message = "Choose a status from the list") String status) {
    }

    // An assignment cannot move to another offering, so there is no offeringId here.
    public record AssignmentUpdate(
            @NotBlank(message = "Enter a title") @Size(max = 200, message = "Title must be at most 200 characters")
            @Pattern(regexp = Rules.TITLE, message = "Title" + Rules.TITLE_MESSAGE) String title,
            @Size(max = 10000, message = "Instructions must be at most 10000 characters") String description,
            @NotNull(message = "Enter the due date") OffsetDateTime dueAt,
            @NotNull(message = "Enter the highest marks")
            @DecimalMin(value = "0.01", message = "Highest marks must be more than 0")
            @Digits(integer = 4, fraction = 2, message = "Highest marks can be at most 9999.99, with 2 decimals") BigDecimal maxMarks,
            @DecimalMin(value = "0", message = "Weight must be from 0 to 100")
            @DecimalMax(value = "100", message = "Weight must be from 0 to 100")
            @Digits(integer = 3, fraction = 2, message = "Weight can have at most 2 decimals") BigDecimal weightPercent,
            boolean allowLate,
            @NotNull(message = "Choose a status")
            @Pattern(regexp = "DRAFT|PUBLISHED|CLOSED", message = "Choose a status from the list") String status) {
    }

    // submittedAt is the version the teacher looked at. If the student submitted
    // again after that, the marks are refused.
    public record GradeRequest(
            @NotNull(message = "Enter the marks")
            @DecimalMin(value = "0", message = "Marks can't be below 0")
            @Digits(integer = 4, fraction = 2, message = "Marks can be at most 9999.99, with 2 decimals") BigDecimal marks,
            @Size(max = 10000, message = "Feedback must be at most 10000 characters") String feedback,
            @NotNull OffsetDateTime submittedAt) {
    }
}
