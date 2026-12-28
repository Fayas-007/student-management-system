package com.fayas.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Course;

public interface CourseRepository extends JpaRepository<Course, Long> {

    // The attribute paths are loaded in the same query, not one by one for each row.
    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"department"})
    List<Course> findAll();

    Optional<Course> findByCode(String code);

    @PlainRead
    @EntityGraph(attributePaths = {"department"})
    @Query("""
            select c from Course c
            where (:departmentId is null or c.department.id = :departmentId)
              and (lower(c.code) like :pattern escape '!'
                or lower(c.name) like :pattern escape '!')
            """)
    Page<Course> search(
            @Param("pattern") String pattern,
            @Param("departmentId") Long departmentId,
            Pageable pageable);
}
