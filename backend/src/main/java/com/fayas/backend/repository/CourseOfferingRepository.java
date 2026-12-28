package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import com.fayas.backend.entity.CourseOffering;

import jakarta.persistence.LockModeType;

public interface CourseOfferingRepository extends JpaRepository<CourseOffering, Long> {

    // The attribute paths are loaded in the same query, not one by one for each row.
    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"course", "term", "teacher", "batch"})
    List<CourseOffering> findAll();

    @PlainRead
    @EntityGraph(attributePaths = {"course", "term", "teacher", "batch"})
    List<CourseOffering> findByTeacherId(Long teacherId);

    List<CourseOffering> findByCourseIdAndTermId(Long courseId, Long termId);

    void deleteByCourseId(Long courseId);

    // Locks the row, so that results are published by one person at a time.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CourseOffering o where o.id = :id")
    Optional<CourseOffering> lockById(@Param("id") Long id);

    @PlainRead
    @EntityGraph(attributePaths = {"course", "term", "teacher", "batch"})
    @Query("""
            select o from CourseOffering o
            join o.course c
            join o.term tm
            left join o.teacher t
            left join o.batch b
            where (:termId is null or tm.id = :termId)
              and (:batchId is null or b.id = :batchId)
              and (:teacherId is null or t.id = :teacherId)
              and (:noTeacher = false or t.id is null)
              and (:status is null or o.status = :status)
              and (lower(c.code) like :pattern escape '!'
                or lower(c.name) like :pattern escape '!'
                or lower(b.name) like :pattern escape '!'
                or lower(concat(t.firstName, ' ', t.lastName)) like :pattern escape '!')
            """)
    Page<CourseOffering> search(
            @Param("pattern") String pattern,
            @Param("termId") Long termId,
            @Param("batchId") Long batchId,
            @Param("teacherId") Long teacherId,
            @Param("noTeacher") boolean noTeacher,
            @Param("status") String status,
            Pageable pageable);
}
