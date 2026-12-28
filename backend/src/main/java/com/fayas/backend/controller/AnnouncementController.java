package com.fayas.backend.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.AnnouncementRequests.AnnouncementCreate;
import com.fayas.backend.dto.request.AnnouncementRequests.AnnouncementUpdate;
import com.fayas.backend.dto.response.AnnouncementResponse;
import com.fayas.backend.dto.response.FeedResponse;
import com.fayas.backend.service.AnnouncementService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/announcements")
public class AnnouncementController {

    private final AnnouncementService service;

    public AnnouncementController(AnnouncementService service) {
        this.service = service;
    }

    @GetMapping
    public FeedResponse<AnnouncementResponse> getAll(
            @RequestParam(required = false) Long before,
            @RequestParam(defaultValue = "20") int limit,
            Authentication authentication) {
        return service.getAll(before, limit, authentication);
    }

    @GetMapping("/{id}")
    public AnnouncementResponse getOne(@PathVariable Long id, Authentication authentication) {
        return service.getOne(id, authentication);
    }

    @PostMapping
    public AnnouncementResponse create(
            @Valid @RequestBody AnnouncementCreate request, Authentication authentication) {
        return service.create(request, authentication);
    }

    @PutMapping("/{id}")
    public AnnouncementResponse update(
            @PathVariable Long id,
            @Valid @RequestBody AnnouncementUpdate request,
            Authentication authentication) {
        return service.update(id, request, authentication);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, Authentication authentication) {
        service.delete(id, authentication);
    }
}
