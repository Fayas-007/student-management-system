package com.fayas.backend.repository;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Teacher;

public interface TeacherRepository extends JpaRepository<Teacher, Long> {

    // The attribute paths are loaded in the same query, not one by one for each row.
    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"user", "department"})
    List<Teacher> findAll();

    @PlainRead
    @EntityGraph(attributePaths = {"user", "department"})
    Optional<Teacher> findByUserId(Long userId);

    @PlainRead
    @EntityGraph(attributePaths = {"user", "department"})
    List<Teacher> findByUserIdIn(Collection<Long> userIds);
}