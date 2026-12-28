package com.fayas.backend.dto.request;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;

public final class StructureRequests {

        private StructureRequests() {
        }

        public record TeacherUpdate(
                        @NotBlank @Size(max = 100) String firstName,
                        @Size(max = 100) String lastName,
                        @Size(max = 20) String phone,
                        Long departmentId,
                        @Size(max = 100) String jobTitle) {
        }

        public record BatchRequest(
                        @NotNull Long programId,
                        @NotBlank @Size(max = 50) String name,
                        LocalDate startDate,
                        @Pattern(regexp = "ACTIVE|GRADUATED") String status) {
        }

        public record BatchStudentsRequest(
                        @NotEmpty List<@NotNull Long> studentIds) {
        }

        public record TermRequest(
                        @NotBlank @Size(max = 100) String name,
                        @NotNull LocalDate startDate,
                        @NotNull LocalDate endDate) {
        }

        public record StudentBatchRequest(Long batchId) {
        }

        public record EnrollBatchRequest(Long batchId) {
        }

        public record CurriculumOfferingsRequest(
                        @NotNull Long batchId,
                        @NotNull @Min(1) Integer semester,
                        @NotNull Long termId) {
        }

        public record OfferingRequest(
                        @NotNull Long courseId,
                        @NotNull Long termId,
                        Long teacherId,
                        Long batchId,
                        @Min(1) Integer capacity,
                        @Pattern(regexp = "OPEN|CLOSED") String status,
                        LocalDate startDate,
                        LocalDate endDate) {
        }
}