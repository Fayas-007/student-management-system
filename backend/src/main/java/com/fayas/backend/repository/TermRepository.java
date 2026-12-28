package com.fayas.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.fayas.backend.entity.Term;

public interface TermRepository extends JpaRepository<Term, Long> {

    @Override
    @PlainRead
    List<Term> findAll();

    Optional<Term> findByNameIgnoreCase(String name);

    // Flush and clear, so a term loaded after this call has the new value.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Term t set t.currentTerm = false where t.currentTerm = true")
    void clearCurrent();
}