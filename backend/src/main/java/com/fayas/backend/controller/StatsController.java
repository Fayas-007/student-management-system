package com.fayas.backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fayas.backend.dto.response.StatsResponse;
import com.fayas.backend.service.StatsService;

@RestController
public class StatsController {

    private final StatsService service;

    public StatsController(StatsService service) {
        this.service = service;
    }

    // Admin only: see SecurityConfig.
    @GetMapping("/api/stats")
    public StatsResponse getStats() {
        return service.getStats();
    }
}
