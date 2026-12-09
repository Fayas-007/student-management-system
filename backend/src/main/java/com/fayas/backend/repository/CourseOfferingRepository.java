package com.fayas.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.CourseOffering;

public interface CourseOfferingRepository extends JpaRepository<CourseOffering, Long> {

    List<CourseOffering> findByTeacherId(Long teacherId);

    List<CourseOffering> findByCourseIdAndTermId(Long courseId, Long termId);

    Optional<CourseOffering> findFirstByCourseIdOrderByTermStartDateDesc(Long courseId);

    void deleteByCourseId(Long courseId);
}