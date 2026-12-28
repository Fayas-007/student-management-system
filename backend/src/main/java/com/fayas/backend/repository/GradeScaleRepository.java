package com.fayas.backend.repository;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.GradeScale;

public interface GradeScaleRepository extends JpaRepository<GradeScale, BigDecimal> {

    List<GradeScale> findAllByOrderByMinPercentDesc();
}
