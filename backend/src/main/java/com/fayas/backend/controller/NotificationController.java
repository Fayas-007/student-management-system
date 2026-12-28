package com.fayas.backend.controller;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.response.NotificationResponse;
import com.fayas.backend.dto.response.FeedResponse;
import com.fayas.backend.service.NotificationService;

/** Always the notifications of the logged-in user. */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public FeedResponse<NotificationResponse> getMine(
            @RequestParam(required = false) Long before,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(defaultValue = "false") boolean unread,
            Authentication authentication) {
        return service.getMine(before, limit, unread, authentication);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> countUnread(Authentication authentication) {
        return Map.of("count", service.countUnread(authentication));
    }

    @PutMapping("/{id}/read")
    public void markRead(@PathVariable Long id, Authentication authentication) {
        service.markRead(id, authentication);
    }

    // With ?link=/dashboard/... only the ones that open that page.
    @PutMapping("/read-all")
    public void markAllRead(
            @RequestParam(required = false) String link, Authentication authentication) {
        service.markAllRead(link, authentication);
    }
}
