package com.fayas.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.fayas.backend.dto.request.ProgramRequests.AddCourseRequest;
import com.fayas.backend.dto.request.ProgramRequests.ProgramRequest;
import com.fayas.backend.dto.request.ProgramRequests.UpdateCourseRequest;
import com.fayas.backend.dto.response.ProgramResponses.ProgramCourseResponse;
import com.fayas.backend.dto.response.ProgramResponses.ProgramResponse;
import com.fayas.backend.service.ProgramService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/programs")
public class ProgramController {

    private final ProgramService service;

    public ProgramController(ProgramService service) {
        this.service = service;
    }

    @GetMapping
    public List<ProgramResponse> getPrograms() {
        return service.getPrograms();
    }

    @GetMapping("/{id}")
    public ProgramResponse getProgram(@PathVariable Long id) {
        return service.getProgram(id);
    }

    @PostMapping
    public ProgramResponse create(@Valid @RequestBody ProgramRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ProgramResponse update(
            @PathVariable Long id, @Valid @RequestBody ProgramRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    // ---------- curriculum ----------

    @GetMapping("/{id}/courses")
    public List<ProgramCourseResponse> getCourses(@PathVariable Long id) {
        return service.getCourses(id);
    }

    @PostMapping("/{id}/courses")
    public ProgramCourseResponse addCourse(
            @PathVariable Long id, @Valid @RequestBody AddCourseRequest request) {
        return service.addCourse(id, request);
    }

    @PutMapping("/{id}/courses/{courseId}")
    public ProgramCourseResponse updateCourse(
            @PathVariable Long id, @PathVariable Long courseId,
            @Valid @RequestBody UpdateCourseRequest request) {
        return service.updateCourse(id, courseId, request);
    }

    @DeleteMapping("/{id}/courses/{courseId}")
    public void removeCourse(@PathVariable Long id, @PathVariable Long courseId) {
        service.removeCourse(id, courseId);
    }
}
