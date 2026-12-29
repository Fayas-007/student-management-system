package com.fayas.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.PastStudy;

public interface PastStudyRepository extends JpaRepository<PastStudy, Long> {

    @PlainRead
    List<PastStudy> findByStudentIdOrderById(Long studentId);
}
