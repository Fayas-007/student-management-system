package com.fayas.backend.controller;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.AssessmentRequests.AssessmentCreate;
import com.fayas.backend.dto.request.AssessmentRequests.AssessmentDetails;
import com.fayas.backend.dto.request.AssessmentRequests.MarksRequest;
import com.fayas.backend.dto.response.ResultResponses.AssessmentResponse;
import com.fayas.backend.dto.response.ResultResponses.StudentMarkResponse;
import com.fayas.backend.service.AssessmentService;

import jakarta.validation.Valid;

/** Exams and quizzes of an offering. */
@RestController
@RequestMapping("/api/assessments")
public class AssessmentController {

    private final AssessmentService service;

    public AssessmentController(AssessmentService service) {
        this.service = service;
    }

    @GetMapping
    public List<AssessmentResponse> getAssessments(
            @RequestParam Long offeringId, Authentication authentication) {
        return service.getAssessments(offeringId, authentication);
    }

    @PostMapping
    public AssessmentResponse create(
            @Valid @RequestBody AssessmentCreate request, Authentication authentication) {
        return service.create(request, authentication);
    }

    @PutMapping("/{id}")
    public AssessmentResponse update(
            @PathVariable Long id,
            @Valid @RequestBody AssessmentDetails request,
            Authentication authentication) {
        return service.update(id, request, authentication);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, Authentication authentication) {
        service.delete(id, authentication);
    }

    @GetMapping("/{id}/marks")
    public List<StudentMarkResponse> getMarks(
            @PathVariable Long id, Authentication authentication) {
        return service.getMarks(id, authentication);
    }

    @PutMapping("/{id}/marks")
    public List<StudentMarkResponse> saveMarks(
            @PathVariable Long id,
            @Valid @RequestBody MarksRequest request,
            Authentication authentication) {
        return service.saveMarks(id, request, authentication);
    }
}
