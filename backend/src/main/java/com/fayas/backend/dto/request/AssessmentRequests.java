package com.fayas.backend.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AssessmentRequests {

    private AssessmentRequests() {
    }

    public record AssessmentCreate(
            @NotNull Long offeringId,
            @NotNull @Valid AssessmentDetails details) {
    }

    // An exam cannot move to another offering, so an update has only these.
    public record AssessmentDetails(
            @NotBlank @Size(max = 200) String title,
            @NotNull @Pattern(regexp = "EXAM|QUIZ|PRACTICAL|OTHER") String kind,
            @NotNull @DecimalMin("0.01") @Digits(integer = 4, fraction = 2) BigDecimal maxMarks,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal weightPercent,
            LocalDate heldOn,
            boolean published) {
    }

    public record MarksRequest(
            @NotNull @Size(max = 1000) List<@NotNull @Valid MarkEntry> marks) {
    }

    // Empty marks remove what was entered before. An absent student gets 0.
    public record MarkEntry(
            @NotNull Long studentId,
            @DecimalMin("0") @Digits(integer = 4, fraction = 2) BigDecimal marks,
            @Size(max = 255) String remarks) {
    }
}
