package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Assignment;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {

    @EntityGraph(attributePaths = {"offering.course", "offering.term", "offering.batch"})
    List<Assignment> findAllByOrderByDueAtDesc();

    @EntityGraph(attributePaths = {"offering.course", "offering.term", "offering.batch"})
    List<Assignment> findByOfferingTeacherIdOrderByDueAtDesc(Long teacherId);

    @EntityGraph(attributePaths = {"offering.course", "offering.term", "offering.batch"})
    List<Assignment> findByOfferingIdInAndStatusNotOrderByDueAtDesc(
            Collection<Long> offeringIds, String status);

    // The assignment that a file is attached to.
    Optional<Assignment> findByFilesId(Long fileId);
}
