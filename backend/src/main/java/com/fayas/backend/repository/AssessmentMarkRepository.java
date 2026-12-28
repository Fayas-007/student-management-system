package com.fayas.backend.repository;

import java.util.Collection;
import org.springframework.data.jpa.repository.EntityGraph;
import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fayas.backend.entity.AssessmentMark;

public interface AssessmentMarkRepository extends JpaRepository<AssessmentMark, Long> {

    @EntityGraph(attributePaths = {"student"})
    List<AssessmentMark> findByAssessmentId(Long assessmentId);

    @EntityGraph(attributePaths = {"assessment", "student"})
    List<AssessmentMark> findByAssessmentOfferingId(Long offeringId);

    @EntityGraph(attributePaths = {"assessment"})
    List<AssessmentMark> findByStudentIdAndAssessmentPublishedTrue(Long studentId);

    boolean existsByAssessmentId(Long assessmentId);

    boolean existsByAssessmentOfferingCourseId(Long courseId);

    boolean existsByAssessmentOfferingId(Long offeringId);

    boolean existsByStudentId(Long studentId);

    boolean existsByAssessmentIdAndMarksGreaterThan(Long assessmentId, BigDecimal marks);

    // Marks of students who are still enrolled.
    @Query("""
            select m.assessment.id as id, count(m) as total from AssessmentMark m
            where m.assessment.id in :assessmentIds
              and exists (select e.id from Enrollment e
                          where e.student = m.student
                            and e.offering = m.assessment.offering)
            group by m.assessment.id
            """)
    List<IdCount> countEnrolledWithMarks(@Param("assessmentIds") Collection<Long> assessmentIds);
}
