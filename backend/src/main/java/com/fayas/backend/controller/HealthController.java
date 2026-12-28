package com.fayas.backend.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Says only that the server is up. A free host stops the server when nobody uses it, so the
 * website calls this when it opens, and the server is ready when the visitor signs in.
 */
@RestController
public class HealthController {

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }
}
