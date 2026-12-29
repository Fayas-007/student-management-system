package com.fayas.backend.dto.request;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Min;

import com.fayas.backend.validation.DateBetween;
import com.fayas.backend.validation.Rules;

public final class StructureRequests {

        private StructureRequests() {
        }

        public record TeacherUpdate(
                        @NotBlank(message = "First name is required")
                        @Size(max = 100, message = "First name must be at most 100 characters")
                        @Pattern(regexp = Rules.PERSON_NAME, message = "First name" + Rules.PERSON_NAME_MESSAGE) String firstName,
                        @Size(max = 100, message = "Last name must be at most 100 characters")
                        @Pattern(regexp = Rules.PERSON_NAME, message = "Last name" + Rules.PERSON_NAME_MESSAGE) String lastName,
                        @Size(max = 20, message = "Phone must be at most 20 characters")
                        @Pattern(regexp = Rules.PHONE, message = Rules.PHONE_MESSAGE) String phone,
                        Long departmentId,
                        @Size(max = 100, message = "Job title must be at most 100 characters") String jobTitle) {
        }

        public record BatchRequest(
                        @NotNull(message = "Choose a program") Long programId,
                        @NotBlank(message = "Enter a name")
                        @Size(max = 50, message = "Name must be at most 50 characters")
                        @Pattern(regexp = Rules.TITLE, message = "Name" + Rules.TITLE_MESSAGE) String name,
                        @DateBetween(message = "Check the year of the start date") LocalDate startDate,
                        @Pattern(regexp = "ACTIVE|GRADUATED", message = "Choose a status from the list") String status) {
        }

        public record BatchStudentsRequest(
                        @NotEmpty(message = "Choose at least one student") List<@NotNull Long> studentIds) {
        }

        public record TermRequest(
                        @NotBlank(message = "Enter a name")
                        @Size(max = 100, message = "Name must be at most 100 characters")
                        @Pattern(regexp = Rules.TITLE, message = "Name" + Rules.TITLE_MESSAGE) String name,
                        @NotNull(message = "Enter the start date")
                        @DateBetween(message = "Check the year of the start date") LocalDate startDate,
                        @NotNull(message = "Enter the end date")
                        @DateBetween(message = "Check the year of the end date") LocalDate endDate) {
        }

        public record StudentBatchRequest(Long batchId) {
        }

        public record EnrollBatchRequest(Long batchId) {
        }

        public record CurriculumOfferingsRequest(
                        @NotNull(message = "Choose a batch") Long batchId,
                        @NotNull(message = "Enter the semester")
                        @Min(value = 1, message = "Semester must be from 1 to 20")
                        @Max(value = 20, message = "Semester must be from 1 to 20") Integer semester,
                        @NotNull(message = "Choose a term") Long termId) {
        }

        public record OfferingRequest(
                        @NotNull(message = "Choose a subject") Long courseId,
                        @NotNull(message = "Choose a term") Long termId,
                        Long teacherId,
                        Long batchId,
                        @Min(value = 1, message = "Places must be from 1 to 10000")
                        @Max(value = 10000, message = "Places must be from 1 to 10000") Integer capacity,
                        @Pattern(regexp = "OPEN|CLOSED", message = "Choose a status from the list") String status,
                        @DateBetween(message = "Check the year of the start date") LocalDate startDate,
                        @DateBetween(message = "Check the year of the end date") LocalDate endDate) {
        }
}