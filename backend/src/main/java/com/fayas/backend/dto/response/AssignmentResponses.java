package com.fayas.backend.dto.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;

import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.StoredFile;
import com.fayas.backend.entity.Submission;

public final class AssignmentResponses {

    private AssignmentResponses() {
    }

    public record FileResponse(Long id, String name, long sizeBytes) {

        static List<FileResponse> of(Collection<StoredFile> files) {
            return files.stream()
                    .map(f -> new FileResponse(f.getId(), f.getOriginalName(), f.getSizeBytes()))
                    .toList();
        }
    }

    // submissionCount is for staff, mySubmission is for the logged-in student.
    // The other one is null.
    public record AssignmentResponse(
            Long id, Long offeringId, String courseCode, String courseName,
            String termName, String batchName, String title, String description,
            OffsetDateTime dueAt, BigDecimal maxMarks, BigDecimal weightPercent,
            boolean allowLate, String status, OffsetDateTime publishedAt,
            List<FileResponse> files, Long submissionCount,
            SubmissionResponse mySubmission) {

        public static AssignmentResponse forStaff(Assignment a, long submissionCount) {
            return of(a, submissionCount, null);
        }

        public static AssignmentResponse forStudent(Assignment a, Submission mine) {
            return of(a, null, SubmissionResponse.of(mine));
        }

        private static AssignmentResponse of(
                Assignment a, Long submissionCount, SubmissionResponse mine) {

            CourseOffering o = a.getOffering();

            return new AssignmentResponse(
                    a.getId(), o.getId(),
                    o.getCourse().getCode(), o.getCourse().getName(),
                    o.getTerm().getName(),
                    o.getBatch() == null ? null : o.getBatch().getName(),
                    a.getTitle(), a.getDescription(),
                    a.getDueAt(), a.getMaxMarks(), a.getWeightPercent(),
                    a.isAllowLate(), a.getStatus(), a.getPublishedAt(),
                    FileResponse.of(a.getFiles()), submissionCount, mine);
        }
    }

    public record SubmissionResponse(
            Long id, String textAnswer, List<FileResponse> files, String status,
            OffsetDateTime submittedAt, boolean late,
            BigDecimal marks, String feedback, OffsetDateTime gradedAt) {

        // null in, null out: "nothing submitted".
        public static SubmissionResponse of(Submission s) {
            return s == null ? null
                    : new SubmissionResponse(
                            s.getId(), s.getTextAnswer(), FileResponse.of(s.getFiles()),
                            s.getStatus(), s.getSubmittedAt(), s.isLate(),
                            s.getMarks(), s.getFeedback(), s.getGradedAt());
        }
    }

    // Work that waits for marks. id is the id of the submission.
    public record WaitingWorkResponse(
            Long id, Long assignmentId, String studentName,
            OffsetDateTime submittedAt, boolean late) {
    }

    // One row per student. submission is null when nothing was submitted.
    public record StudentSubmissionResponse(
            Long studentId, String studentName, String studentEmail,
            boolean enrolled, SubmissionResponse submission) {
    }
}
