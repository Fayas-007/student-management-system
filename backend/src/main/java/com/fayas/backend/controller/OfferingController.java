package com.fayas.backend.controller;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.StructureRequests.OfferingRequest;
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

    @GetMapping("/mine")
    public List<MyCourseResponse> getMyCourses(Authentication authentication) {
        return service.getMyCourses(authentication);
    }

    @PostMapping
    public OfferingResponse create(@Valid @RequestBody OfferingRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public OfferingResponse update(
            @PathVariable Long id, @Valid @RequestBody OfferingRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}