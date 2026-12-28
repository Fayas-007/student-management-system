package com.fayas.backend.controller;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.fayas.backend.dto.request.AssignmentRequests.AssignmentCreate;
import com.fayas.backend.dto.request.AssignmentRequests.AssignmentUpdate;
import com.fayas.backend.dto.response.AssignmentResponses.AssignmentResponse;
import com.fayas.backend.dto.response.AssignmentResponses.StudentSubmissionResponse;
import com.fayas.backend.service.AssignmentService;
import com.fayas.backend.service.SubmissionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {

    private final AssignmentService service;
    private final SubmissionService submissionService;

    public AssignmentController(
            AssignmentService service, SubmissionService submissionService) {
        this.service = service;
        this.submissionService = submissionService;
    }

    @GetMapping
    public List<AssignmentResponse> getAssignments(Authentication authentication) {
        return service.getAssignments(authentication);
    }

    @GetMapping("/{id}")
    public AssignmentResponse getAssignment(
            @PathVariable Long id, Authentication authentication) {
        return service.getAssignment(id, authentication);
    }

    @PostMapping
    public AssignmentResponse create(
            @Valid @RequestBody AssignmentCreate request, Authentication authentication) {
        return service.create(request, authentication);
    }

    @PutMapping("/{id}")
    public AssignmentResponse update(
            @PathVariable Long id,
            @Valid @RequestBody AssignmentUpdate request,
            Authentication authentication) {
        return service.update(id, request, authentication);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, Authentication authentication) {
        service.delete(id, authentication);
    }

    @PostMapping(path = "/{id}/files", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AssignmentResponse addFile(
            @PathVariable Long id,
            @RequestParam MultipartFile file,
            Authentication authentication) {
        return service.addFile(id, file, authentication);
    }

    @DeleteMapping("/{id}/files/{fileId}")
    public AssignmentResponse removeFile(
            @PathVariable Long id, @PathVariable Long fileId, Authentication authentication) {
        return service.removeFile(id, fileId, authentication);
    }

    @GetMapping("/{id}/submissions")
    public List<StudentSubmissionResponse> getSubmissions(
            @PathVariable Long id, Authentication authentication) {
        return submissionService.getSubmissions(id, authentication);
    }

    // The student's own submission. Sending it again replaces the old answer.
    @PutMapping(path = "/{id}/submission", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AssignmentResponse submit(
            @PathVariable Long id,
            @RequestParam(required = false) String textAnswer,
            @RequestParam(required = false) List<Long> keepFileIds,
            @RequestParam(required = false) List<MultipartFile> files,
            Authentication authentication) {

        return submissionService.submit(
                id, textAnswer,
                keepFileIds == null ? List.of() : keepFileIds,
                files == null ? List.of() : files,
                authentication);
    }
}
