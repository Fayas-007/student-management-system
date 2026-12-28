package com.fayas.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AnnouncementRequests {

    private AnnouncementRequests() {
    }

    // Give offeringId or batchId. Without both it is for everyone (admin only).
    public record AnnouncementCreate(
            Long offeringId,
            Long batchId,
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 10000) String body) {
    }

    // An announcement keeps its audience, so only the text can change.
    public record AnnouncementUpdate(
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 10000) String body) {
    }
}
