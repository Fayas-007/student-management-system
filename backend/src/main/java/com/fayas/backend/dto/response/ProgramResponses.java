package com.fayas.backend.dto.response;

public final class ProgramResponses {

    private ProgramResponses() {
    }

    public record ProgramResponse(
            Long id, Long departmentId, String departmentName,
            String code, String name, String level, Integer durationMonths,
            String description, String status) {
    }

    // One course in a program's curriculum.
    public record ProgramCourseResponse(
            Long courseId, String courseCode, String courseName,
            Integer credits, Integer semester, boolean core) {
    }
}
