package com.fayas.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Program;

public interface ProgramRepository extends JpaRepository<Program, Long> {

    // The attribute paths are loaded in the same query, not one by one for each row.
    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"department"})
    List<Program> findAll();

    Optional<Program> findByCode(String code);
}
