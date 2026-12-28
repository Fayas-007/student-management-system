package com.fayas.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public final class ResultResponses {

    private ResultResponses() {
    }

    // =========================
    // EXAMS AND QUIZZES (staff)
    // =========================

    public record AssessmentResponse(
            Long id, Long offeringId, String title, String kind,
            BigDecimal maxMarks, BigDecimal weightPercent, LocalDate heldOn,
            boolean published, long markedCount, long studentCount) {
    }

    public record StudentMarkResponse(
            Long studentId, String studentName, String studentEmail,
            BigDecimal marks, String remarks) {
    }

    // =========================
    // RESULTS OF AN OFFERING (staff)
    // =========================

    // problems is empty when the results can be published.
    public record OfferingResultsResponse(
            Long offeringId, String courseCode, String courseName,
            String termName, String batchName,
            BigDecimal weightTotal, List<ResultItem> items,
            List<ResultRow> rows, List<String> problems) {
    }

    // kind is ASSIGNMENT or the kind of the assessment.
    public record ResultItem(
            Long id, String kind, String title,
            BigDecimal maxMarks, BigDecimal weightPercent) {
    }

    // marks has one entry per item, in the same order. The first total, grade and
    // points are worked out now (empty while something is missing), published is
    // what the student sees. outOfDate: publishing again would change something.
    public record ResultRow(
            Long studentId, String studentName, String studentEmail,
            List<ItemMark> marks,
            BigDecimal totalPercent, String grade, BigDecimal gradePoints,
            PublishedResult published, boolean outOfDate) {
    }

    /**
     * MARKED: has marks.
     * NOT_SUBMITTED: nothing was handed in and it is too late now, counts as 0.
     * CAN_SUBMIT: nothing was handed in yet, but the student still can.
     * NOT_MARKED: the teacher has to enter marks.
     */
    public enum MarkState {
        MARKED, NOT_SUBMITTED, CAN_SUBMIT, NOT_MARKED
    }

    public record ItemMark(MarkState state, BigDecimal marks) {
    }

    public record PublishedResult(
            BigDecimal totalPercent, String grade, BigDecimal gradePoints,
            OffsetDateTime publishedAt) {
    }

    // =========================
    // A STUDENT'S OWN RESULTS
    // =========================

    // gpa is empty until a result with credits is published.
    public record MyResultsResponse(
            BigDecimal gpa, int gpaCredits,
            List<MyResult> results, List<MyExam> exams) {
    }

    // countsInGpa is false for the weaker attempts of a retaken course.
    public record MyResult(
            Long offeringId, String courseCode, String courseName, String termName,
            int credits, BigDecimal totalPercent, String grade,
            BigDecimal gradePoints, OffsetDateTime publishedAt, boolean countsInGpa) {
    }

    // marks is empty while the teacher has not entered them.
    public record MyExam(
            Long id, String courseCode, String courseName, String termName,
            String title, String kind, LocalDate heldOn,
            BigDecimal maxMarks, BigDecimal weightPercent,
            BigDecimal marks, String remarks) {
    }
}
