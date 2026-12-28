package com.fayas.backend.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import com.fayas.backend.validation.Rules;

public final class AnnouncementRequests {

    private AnnouncementRequests() {
    }

    // Give offeringId or batchId. Without both it is for everyone (admin only).
    public record AnnouncementCreate(
            Long offeringId,
            Long batchId,
            @NotBlank(message = "Enter a title") @Size(max = 200, message = "Title must be at most 200 characters")
            @Pattern(regexp = Rules.TITLE, message = "Title" + Rules.TITLE_MESSAGE) String title,
            @NotBlank(message = "Write the message")
            @Size(max = 10000, message = "Message must be at most 10000 characters") String body) {
    }

    // An announcement keeps its audience, so only the text can change.
    public record AnnouncementUpdate(
            @NotBlank(message = "Enter a title") @Size(max = 200, message = "Title must be at most 200 characters")
            @Pattern(regexp = Rules.TITLE, message = "Title" + Rules.TITLE_MESSAGE) String title,
            @NotBlank(message = "Write the message")
            @Size(max = 10000, message = "Message must be at most 10000 characters") String body) {
    }
}
