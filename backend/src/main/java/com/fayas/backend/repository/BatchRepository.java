package com.fayas.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Batch;

public interface BatchRepository extends JpaRepository<Batch, Long> {

    Optional<Batch> findByDepartmentIdAndNameIgnoreCase(Long departmentId, String name);
}