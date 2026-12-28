package com.fayas.backend.controller;

import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.StructureRequests.BatchRequest;
import com.fayas.backend.dto.request.StructureRequests.BatchStudentsRequest;
import com.fayas.backend.dto.request.StructureRequests.TeacherUpdate;
import com.fayas.backend.dto.request.StructureRequests.TermRequest;
import com.fayas.backend.dto.response.StructureResponses.BatchResponse;
import com.fayas.backend.dto.response.StructureResponses.TeacherResponse;
import com.fayas.backend.dto.response.StructureResponses.TermResponse;
import com.fayas.backend.dto.response.StudentResponse;
import com.fayas.backend.service.StructureService;
import com.fayas.backend.service.StudentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class StructureController {

    private final StructureService service;
    private final StudentService studentService;

    public StructureController(StructureService service, StudentService studentService) {
        this.service = service;
        this.studentService = studentService;
    }

    // ---------- teachers ----------

    @GetMapping("/teachers")
    public List<TeacherResponse> getTeachers() {
        return service.getTeachers();
    }

    @GetMapping("/teachers/me")
    public TeacherResponse getMyTeacherProfile(Authentication authentication) {
        return service.getMyTeacherProfile(authentication);
    }

    @PutMapping("/teachers/{id}")
    public TeacherResponse updateTeacher(
            @PathVariable Long id, @Valid @RequestBody TeacherUpdate request) {
        return service.updateTeacher(id, request);
    }

    // ---------- batches ----------

    @GetMapping("/batches")
    public List<BatchResponse> getBatches(
            @RequestParam(required = false) Long programId) {
        return service.getBatches(programId);
    }

    // With ?page=... : one page, see PageParams
    @GetMapping(value = "/batches", params = "page")
    public PageResponse<BatchResponse> getBatches(
            PageParams params,
            @RequestParam(required = false) Long programId,
            @RequestParam(required = false) String status) {
        return service.getBatches(params, programId, status);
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

    @GetMapping("/batches/{id}/students")
    public List<StudentResponse> getBatchStudents(@PathVariable Long id) {
        return studentService.getBatchStudents(id);
    }

    // Adds the listed students. Students already in the batch stay in it.
    @PutMapping("/batches/{id}/students")
    public List<StudentResponse> assignStudents(
            @PathVariable Long id, @Valid @RequestBody BatchStudentsRequest request) {
        return studentService.assignToBatch(id, request.studentIds());
    }

    @DeleteMapping("/batches/{id}/students/{studentId}")
    public void removeStudent(@PathVariable Long id, @PathVariable Long studentId) {
        studentService.removeFromBatch(id, studentId);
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