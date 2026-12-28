package com.fayas.backend.controller;

import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.EnrollmentRequest;
import com.fayas.backend.dto.response.EnrollmentResponse;
import com.fayas.backend.service.EnrollmentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping
    public List<EnrollmentResponse> getEnrollments(
            Authentication authentication) {

        return enrollmentService.getEnrollmentsForUser(authentication);
    }

    // With ?page=... : one page, see PageParams
    @GetMapping(params = "page")
    public PageResponse<EnrollmentResponse> getEnrollments(
            Authentication authentication,
            PageParams params,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long offeringId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long termId) {

        return enrollmentService.getEnrollments(
                authentication, params, studentId, offeringId, courseId, termId);
    }

    @GetMapping("/{id}")
    public EnrollmentResponse getEnrollmentById(
            @PathVariable Long id,
            Authentication authentication) {

        return enrollmentService.getEnrollmentByIdForUser(
                id,
                authentication
        );
    }

    @PostMapping
    public EnrollmentResponse createEnrollment(
            @Valid @RequestBody EnrollmentRequest request) {

        return enrollmentService.createEnrollment(request);
    }

    @PutMapping("/{id}")
    public EnrollmentResponse updateEnrollment(
            @PathVariable Long id,
            @Valid @RequestBody EnrollmentRequest request) {

        return enrollmentService.updateEnrollment(id, request);
    }

    @DeleteMapping("/{id}")
    public void deleteEnrollment(@PathVariable Long id) {
        enrollmentService.deleteEnrollment(id);
    }
}