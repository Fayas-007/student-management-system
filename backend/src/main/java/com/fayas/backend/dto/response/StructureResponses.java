package com.fayas.backend.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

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
                        LocalDate startDate, String status, long studentCount,
                        Long programId, String programCode, String programName,
                        LocalDate expectedEndDate) {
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

        // skipped: codes of courses this batch already has in that term.
        public record CurriculumOfferingsResponse(
                        List<OfferingResponse> created, List<String> skipped) {
        }

        public record MyCourseResponse(
                        OfferingResponse offering, String grade, OffsetDateTime enrolledAt) {
        }

        public record EnrollBatchResponse(
                        int totalStudents, int enrolled, int alreadyEnrolled, int skippedFull) {
        }
}