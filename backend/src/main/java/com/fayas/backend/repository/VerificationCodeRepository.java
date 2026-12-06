package com.fayas.backend.repository;

import com.fayas.backend.entity.VerificationCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VerificationCodeRepository extends JpaRepository<VerificationCode, Long> {

    Optional<VerificationCode> findFirstByUserIdAndPurposeOrderByCreatedAtDesc(
            Long userId, String purpose);
}