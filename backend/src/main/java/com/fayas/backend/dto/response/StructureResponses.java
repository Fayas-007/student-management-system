package com.fayas.backend.dto.response;

import java.time.LocalDate;

public final class StructureResponses {

    private StructureResponses() {
    }

    public record TeacherResponse(
            Long id, Long userId, String firstName, String lastName,
            String email, String phone, Long departmentId,
            String departmentName, String jobTitle) {
    }

    public record BatchResponse(
            Long id, Long departmentId, String departmentName, String name,
            LocalDate startDate, String status, long studentCount) {
    }

    public record TermResponse(
            Long id, String name, LocalDate startDate,
            LocalDate endDate, boolean current) {
    }
}