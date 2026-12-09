package com.fayas.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.StructureRequests.BatchRequest;
import com.fayas.backend.dto.request.StructureRequests.TeacherUpdate;
import com.fayas.backend.dto.request.StructureRequests.TermRequest;
import com.fayas.backend.dto.response.StructureResponses.BatchResponse;
import com.fayas.backend.dto.response.StructureResponses.TeacherResponse;
import com.fayas.backend.dto.response.StructureResponses.TermResponse;
import com.fayas.backend.service.StructureService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class StructureController {

    private final StructureService service;

    public StructureController(StructureService service) {
        this.service = service;
    }

    // ---------- teachers ----------

    @GetMapping("/teachers")
    public List<TeacherResponse> getTeachers() {
        return service.getTeachers();
    }

    @PutMapping("/teachers/{id}")
    public TeacherResponse updateTeacher(
            @PathVariable Long id, @Valid @RequestBody TeacherUpdate request) {
        return service.updateTeacher(id, request);
    }

    // ---------- batches ----------

    @GetMapping("/batches")
    public List<BatchResponse> getBatches() {
        return service.getBatches();
    }

    @PostMapping("/batches")
    public BatchResponse createBatch(@Valid @RequestBody BatchRequest request) {
        return service.createBatch(request);
    }

    @PutMapping("/batches/{id}")
    public BatchResponse updateBatch(
            @PathVariable Long id, @Valid @RequestBody BatchRequest request) {
        return service.updateBatch(id, request);
    }

    @DeleteMapping("/batches/{id}")
    public void deleteBatch(@PathVariable Long id) {
        service.deleteBatch(id);
    }

    // ---------- terms ----------

    @GetMapping("/terms")
    public List<TermResponse> getTerms() {
        return service.getTerms();
    }

    @PostMapping("/terms")
    public TermResponse createTerm(@Valid @RequestBody TermRequest request) {
        return service.createTerm(request);
    }

    @PutMapping("/terms/{id}")
    public TermResponse updateTerm(
            @PathVariable Long id, @Valid @RequestBody TermRequest request) {
        return service.updateTerm(id, request);
    }

    @PutMapping("/terms/{id}/current")
    public TermResponse makeCurrent(@PathVariable Long id) {
        return service.makeCurrent(id);
    }

    @DeleteMapping("/terms/{id}")
    public void deleteTerm(@PathVariable Long id) {
        service.deleteTerm(id);
    }
}