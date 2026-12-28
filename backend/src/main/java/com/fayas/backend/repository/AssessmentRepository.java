package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Assessment;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {

    List<Assessment> findByOfferingIdOrderById(Long offeringId);

    @EntityGraph(attributePaths = {"offering.course", "offering.term"})
    List<Assessment> findByOfferingIdInAndPublishedTrueOrderByIdDesc(Collection<Long> offeringIds);
}
