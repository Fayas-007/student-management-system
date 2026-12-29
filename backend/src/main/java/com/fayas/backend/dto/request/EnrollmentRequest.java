package com.fayas.backend.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// The course is not sent: it always comes from the chosen offering.
public class EnrollmentRequest {

    @NotNull(message = "Choose a student")
    private Long studentId;

    @NotNull(message = "Choose when the subject runs")
    private Long offeringId;

    @Size(max = 5, message = "Grade must be at most 5 characters")
    private String grade;

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getGrade() {
        return grade;
    }

    public void setGrade(String grade) {
        this.grade = grade;
    }

    public Long getOfferingId() {
        return offeringId;
    }

    public void setOfferingId(Long offeringId) {
        this.offeringId = offeringId;
    }
}