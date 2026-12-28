package com.fayas.backend.dto.response;

import java.time.OffsetDateTime;

/** audience: "Everyone", "CS101 Programming (Term 1)" or "Batch 25.1". */
public record AnnouncementResponse(
        Long id,
        String title,
        String body,
        Long offeringId,
        Long batchId,
        String audience,
        String authorName,
        OffsetDateTime createdAt,
        boolean canEdit) {
}
