package com.fayas.backend.controller;

import com.fayas.backend.dto.response.AssignmentResponses.WaitingWorkResponse;
import org.springframework.web.bind.annotation.GetMapping;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.AssignmentRequests.GradeRequest;
import com.fayas.backend.dto.response.AssignmentResponses.SubmissionResponse;
import com.fayas.backend.service.SubmissionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/submissions")
public class SubmissionController {

    private final SubmissionService service;

    public SubmissionController(SubmissionService service) {
        this.service = service;
    }

    @GetMapping("/waiting")
    public List<WaitingWorkResponse> getWaiting(Authentication authentication) {
        return service.getWaiting(authentication);
    }

    @PutMapping("/{id}/grade")
    public SubmissionResponse grade(
            @PathVariable Long id,
            @Valid @RequestBody GradeRequest request,
            Authentication authentication) {
        return service.grade(id, request, authentication);
    }
}
