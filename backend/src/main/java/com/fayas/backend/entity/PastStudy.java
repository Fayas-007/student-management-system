package com.fayas.backend.entity;

import java.time.OffsetDateTime;

import jakarta.persistence.*;

/** A degree, diploma or exam that a student finished before, at any institute. */
@Entity
@Table(name = "past_studies")
public class PastStudy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id")
    private Student student;

    // One of validation/Titles, for example "Diploma"
    @Column(nullable = false, length = 50)
    private String title;

    // For example "Information Technology"
    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 150)
    private String institute;

    private Integer finishedYear;

    @Column(nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = OffsetDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getInstitute() {
        return institute;
    }

    public void setInstitute(String institute) {
        this.institute = institute;
    }

    public Integer getFinishedYear() {
        return finishedYear;
    }

    public void setFinishedYear(Integer finishedYear) {
        this.finishedYear = finishedYear;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}
