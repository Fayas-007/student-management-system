package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.ProgramCourse;

public interface ProgramCourseRepository extends JpaRepository<ProgramCourse, ProgramCourse.Key> {

    @PlainRead
    @EntityGraph(attributePaths = {"course"})
    List<ProgramCourse> findByProgramIdOrderBySemesterAscCourseCodeAsc(Long programId);

    List<ProgramCourse> findByProgramIdAndSemesterOrderByCourseCode(Long programId, Integer semester);

    Optional<ProgramCourse> findByProgramIdAndCourseId(Long programId, Long courseId);

    boolean existsByCourseId(Long courseId);
}
