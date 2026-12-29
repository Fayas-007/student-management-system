package com.fayas.backend.dto.request;

import com.fayas.backend.validation.Rules;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class StudyRequests {

    private StudyRequests() {
    }

    // batchId is optional: the office can choose the batch later.
    public record ProgramChoice(
            @NotNull(message = "Choose a program") Long programId,
            Long batchId) {
    }

    public record PastStudyRequest(
            @NotBlank(message = "Choose the title of the past study") String title,
            @NotBlank(message = "Enter what the past study was about")
            @Size(max = 150, message = "The name of a past study must be at most 150 characters")
            @Pattern(regexp = Rules.TITLE, message = "The name of a past study" + Rules.TITLE_MESSAGE) String name,
            @Size(max = 150, message = "Institute must be at most 150 characters")
            @Pattern(regexp = Rules.TITLE, message = "Institute" + Rules.TITLE_MESSAGE) String institute,
            @Min(value = 1950, message = "Check the year of the past study")
            @Max(value = 2100, message = "Check the year of the past study") Integer finishedYear) {
    }
}
