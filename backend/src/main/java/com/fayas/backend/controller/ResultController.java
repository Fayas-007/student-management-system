package com.fayas.backend.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.response.ResultResponses.MyResultsResponse;
import com.fayas.backend.dto.response.ResultResponses.OfferingResultsResponse;
import com.fayas.backend.service.ResultService;

@RestController
@RequestMapping("/api/results")
public class ResultController {

    private final ResultService service;

    public ResultController(ResultService service) {
        this.service = service;
    }

    // The logged-in student's published results and GPA.
    @GetMapping("/mine")
    public MyResultsResponse getMyResults(Authentication authentication) {
        return service.getMyResults(authentication);
    }

    @GetMapping("/offerings/{offeringId}")
    public OfferingResultsResponse getOfferingResults(
            @PathVariable Long offeringId, Authentication authentication) {
        return service.getOfferingResults(offeringId, authentication);
    }

    @PostMapping("/offerings/{offeringId}/publish")
    public OfferingResultsResponse publish(
            @PathVariable Long offeringId, Authentication authentication) {
        return service.publish(offeringId, authentication);
    }

    @DeleteMapping("/offerings/{offeringId}")
    public OfferingResultsResponse withdraw(
            @PathVariable Long offeringId, Authentication authentication) {
        return service.withdraw(offeringId, authentication);
    }
}
