package com.fayas.backend.entity;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import jakarta.persistence.*;

/**
 * The published result of one enrollment. It is a snapshot: changing marks later
 * does not change it until the results are published again.
 */
@Entity
@Table(name = "final_results")
public class FinalResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false)
    @JoinColumn(name = "enrollment_id", unique = true)
    private Enrollment enrollment;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal totalPercent;

    @Column(nullable = false, length = 5)
    private String grade;

    @Column(nullable = false, precision = 3, scale = 2)
    private BigDecimal gradePoints;

    // The credits of the course when the result was published.
    @Column(nullable = false)
    private Integer credits;

    @ManyToOne
    @JoinColumn(name = "published_by")
    private Teacher publishedBy;

    @Column(nullable = false)
    private OffsetDateTime publishedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Enrollment getEnrollment() {
        return enrollment;
    }

    public void setEnrollment(Enrollment enrollment) {
        this.enrollment = enrollment;
    }

    public BigDecimal getTotalPercent() {
        return totalPercent;
    }

    public void setTotalPercent(BigDecimal totalPercent) {
        this.totalPercent = totalPercent;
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

    public Integer getCredits() {
        return credits;
    }

    public void setCredits(Integer credits) {
        this.credits = credits;
    }

    public Teacher getPublishedBy() {
        return publishedBy;
    }

    public void setPublishedBy(Teacher publishedBy) {
        this.publishedBy = publishedBy;
    }

    public OffsetDateTime getPublishedAt() {
        return publishedAt;
    }

    public void setPublishedAt(OffsetDateTime publishedAt) {
        this.publishedAt = publishedAt;
    }
}
