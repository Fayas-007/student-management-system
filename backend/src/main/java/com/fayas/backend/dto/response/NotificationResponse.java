package com.fayas.backend.dto.response;

import java.time.OffsetDateTime;

import com.fayas.backend.entity.Notification;

public record NotificationResponse(
        Long id,
        String type,
        String title,
        String body,
        String link,
        boolean read,
        OffsetDateTime createdAt) {

    public static NotificationResponse of(Notification n) {
        return new NotificationResponse(
                n.getId(), n.getType(), n.getTitle(), n.getBody(), n.getLink(),
                n.getReadAt() != null, n.getCreatedAt());
    }
}
