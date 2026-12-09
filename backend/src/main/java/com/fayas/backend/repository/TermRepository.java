package com.fayas.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.fayas.backend.entity.Term;

public interface TermRepository extends JpaRepository<Term, Long> {

    Optional<Term> findByNameIgnoreCase(String name);

    @Modifying
    @Query("update Term t set t.current = false where t.current = true")
    void clearCurrent();
}