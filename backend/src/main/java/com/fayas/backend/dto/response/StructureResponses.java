package com.fayas.backend.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;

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

        public record OfferingResponse(
                        Long id, Long courseId, String courseCode, String courseName,
                        Integer credits, Long termId, String termName,
                        Long teacherId, String teacherName, Long batchId, String batchName,
                        Integer capacity, long enrolledCount, String status,
                        LocalDate startDate, LocalDate endDate, Integer durationWeeks) {
        }

        public record MyCourseResponse(
                        OfferingResponse offering, String grade, OffsetDateTime enrolledAt) {
        }
}