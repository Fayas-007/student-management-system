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

import com.fayas.backend.validation.DateBetween;
import com.fayas.backend.validation.Rules;

public final class AssessmentRequests {

    private AssessmentRequests() {
    }

    public record AssessmentCreate(
            @NotNull(message = "Choose a subject") Long offeringId,
            @NotNull @Valid AssessmentDetails details) {
    }

    // An exam cannot move to another offering, so an update has only these.
    public record AssessmentDetails(
            @NotBlank(message = "Enter a title") @Size(max = 200, message = "Title must be at most 200 characters")
            @Pattern(regexp = Rules.TITLE, message = "Title" + Rules.TITLE_MESSAGE) String title,
            @NotNull(message = "Choose a type")
            @Pattern(regexp = "EXAM|QUIZ|PRACTICAL|OTHER", message = "Choose a type from the list") String kind,
            @NotNull(message = "Enter the highest marks")
            @DecimalMin(value = "0.01", message = "Highest marks must be more than 0")
            @Digits(integer = 4, fraction = 2, message = "Highest marks can be at most 9999.99, with 2 decimals") BigDecimal maxMarks,
            @NotNull(message = "Enter the weight")
            @DecimalMin(value = "0", message = "Weight must be from 0 to 100")
            @DecimalMax(value = "100", message = "Weight must be from 0 to 100")
            @Digits(integer = 3, fraction = 2, message = "Weight can have at most 2 decimals") BigDecimal weightPercent,
            @DateBetween(message = "Check the year of the exam date") LocalDate heldOn,
            boolean published) {
    }

    public record MarksRequest(
            @NotNull @Size(max = 1000) List<@NotNull @Valid MarkEntry> marks) {
    }

    // Empty marks remove what was entered before. An absent student gets 0.
    public record MarkEntry(
            @NotNull Long studentId,
            @DecimalMin(value = "0", message = "Marks can't be below 0")
            @Digits(integer = 4, fraction = 2, message = "Marks can be at most 9999.99, with 2 decimals") BigDecimal marks,
            @Size(max = 255, message = "Remarks must be at most 255 characters") String remarks) {
    }
}
