package com.fayas.backend.controller;

import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.StructureRequests.CurriculumOfferingsRequest;
import com.fayas.backend.dto.request.StructureRequests.EnrollBatchRequest;
import com.fayas.backend.dto.request.StructureRequests.OfferingRequest;
import com.fayas.backend.dto.response.StructureResponses.CurriculumOfferingsResponse;
import com.fayas.backend.dto.response.StructureResponses.EnrollBatchResponse;
import com.fayas.backend.dto.response.StructureResponses.MyCourseResponse;
import com.fayas.backend.dto.response.StructureResponses.OfferingResponse;
import com.fayas.backend.service.OfferingService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/offerings")
public class OfferingController {

    private final OfferingService service;

    public OfferingController(OfferingService service) {
        this.service = service;
    }

    @GetMapping
    public List<OfferingResponse> getOfferings(Authentication authentication) {
        return service.getOfferings(authentication);
    }

    // With ?page=... : one page, see PageParams
    @GetMapping(params = "page")
    public PageResponse<OfferingResponse> getOfferings(
            Authentication authentication,
            PageParams params,
            @RequestParam(required = false) Long termId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) Long teacherId,
            @RequestParam(defaultValue = "false") boolean noTeacher,
            @RequestParam(required = false) String status) {
        return service.getOfferings(
                authentication, params, termId, batchId, teacherId, noTeacher, status);
    }

    @GetMapping("/mine")
    public List<MyCourseResponse> getMyCourses(Authentication authentication) {
        return service.getMyCourses(authentication);
    }

    @PostMapping
    public OfferingResponse create(@Valid @RequestBody OfferingRequest request) {
        return service.create(request);
    }

    // One offering per course in the batch's curriculum for a semester.
    @PostMapping("/from-curriculum")
    public CurriculumOfferingsResponse createFromCurriculum(
            @Valid @RequestBody CurriculumOfferingsRequest request) {
        return service.createFromCurriculum(request);
    }

    @PutMapping("/{id}")
    public OfferingResponse update(
            @PathVariable Long id, @Valid @RequestBody OfferingRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/enroll-batch")
    public EnrollBatchResponse enrollBatch(
            @PathVariable Long id, @RequestBody EnrollBatchRequest request) {
        return service.enrollBatch(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}