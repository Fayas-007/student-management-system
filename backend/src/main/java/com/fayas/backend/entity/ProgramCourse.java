package com.fayas.backend.entity;

import java.io.Serializable;

import jakarta.persistence.*;

// One course in a program's curriculum. The key is the program and the course.
@Entity
@Table(name = "program_courses")
@IdClass(ProgramCourse.Key.class)
public class ProgramCourse {

    public record Key(Long program, Long course) implements Serializable {
    }

    @Id
    @ManyToOne(optional = false)
    @JoinColumn(name = "program_id")
    private Program program;

    @Id
    @ManyToOne(optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    @Column(name = "semester_no", nullable = false)
    private Integer semester;

    // False = elective.
    @Column(name = "is_core", nullable = false)
    private boolean core = true;

    public Program getProgram() {
        return program;
    }

    public void setProgram(Program program) {
        this.program = program;
    }

    public Course getCourse() {
        return course;
    }

    public void setCourse(Course course) {
        this.course = course;
    }

    public Integer getSemester() {
        return semester;
    }

    public void setSemester(Integer semester) {
        this.semester = semester;
    }

    public boolean isCore() {
        return core;
    }

    public void setCore(boolean core) {
        this.core = core;
    }
}
