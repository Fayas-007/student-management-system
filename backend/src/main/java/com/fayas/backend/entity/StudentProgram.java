package com.fayas.backend.entity;

import java.time.OffsetDateTime;

import jakarta.persistence.*;

/** One program that a student follows. A student has one, or two at the same time. */
@Entity
@Table(name = "student_programs")
public class StudentProgram {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id")
    private Student student;

    // Empty only with a batch from before programs existed.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id")
    private Program program;

    // Empty until the office chooses one.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batch_id")
    private Batch batch;

    @Column(nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = OffsetDateTime.now();
    }

    // Not a program that the student follows now, but a finished one.
    public boolean isFinished() {
        return batch != null && "GRADUATED".equals(batch.getStatus());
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

    public Program getProgram() {
        return program;
    }

    public void setProgram(Program program) {
        this.program = program;
    }

    public Batch getBatch() {
        return batch;
    }

    public void setBatch(Batch batch) {
        this.batch = batch;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}
