package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.FinalResult;

public interface FinalResultRepository extends JpaRepository<FinalResult, Long> {

    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"enrollment"})
    List<FinalResult> findAll();

    Optional<FinalResult> findByEnrollmentId(Long enrollmentId);

    @PlainRead
    @EntityGraph(attributePaths = {"enrollment"})
    List<FinalResult> findByEnrollmentOfferingId(Long offeringId);

    @PlainRead
    @EntityGraph(attributePaths = {"enrollment"})
    List<FinalResult> findByEnrollmentOfferingTeacherUserId(Long userId);

    @PlainRead
    @EntityGraph(attributePaths = {"enrollment"})
    List<FinalResult> findByEnrollmentIdIn(Collection<Long> enrollmentIds);

    @PlainRead
    @EntityGraph(attributePaths = {"enrollment.offering.course", "enrollment.offering.term"})
    List<FinalResult> findByEnrollmentStudentId(Long studentId);

    boolean existsByEnrollmentId(Long enrollmentId);

    boolean existsByEnrollmentOfferingId(Long offeringId);

    boolean existsByEnrollmentOfferingCourseId(Long courseId);
}
