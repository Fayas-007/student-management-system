package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.StoredFile;

public interface StoredFileRepository extends JpaRepository<StoredFile, Long> {
}
