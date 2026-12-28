package com.fayas.backend.entity;

import java.math.BigDecimal;

import jakarta.persistence.*;

/** One step of the grade scale: this grade is for minPercent and above. */
@Entity
@Table(name = "grade_scale")
public class GradeScale {

    @Id
    @Column(precision = 5, scale = 2)
    private BigDecimal minPercent;

    @Column(nullable = false, unique = true, length = 5)
    private String grade;

    @Column(nullable = false, precision = 3, scale = 2)
    private BigDecimal gradePoints;

    public BigDecimal getMinPercent() {
        return minPercent;
    }

    public void setMinPercent(BigDecimal minPercent) {
        this.minPercent = minPercent;
    }

    public String getGrade() {
        return grade;
    }

    public void setGrade(String grade) {
        this.grade = grade;
    }

    public BigDecimal getGradePoints() {
        return gradePoints;
    }

    public void setGradePoints(BigDecimal gradePoints) {
        this.gradePoints = gradePoints;
    }
}
