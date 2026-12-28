package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Batch;

public interface BatchRepository extends JpaRepository<Batch, Long> {

    Optional<Batch> findByDepartmentIdAndNameIgnoreCase(Long departmentId, String name);

    // The attribute paths are loaded in the same query, not one by one for each row.
    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"department", "program"})
    List<Batch> findAll();

    @PlainRead
    @EntityGraph(attributePaths = {"department", "program"})
    List<Batch> findByProgramId(Long programId);

    boolean existsByProgramId(Long programId);

    @PlainRead
    @EntityGraph(attributePaths = {"department", "program"})
    @Query("""
            select b from Batch b
            join b.department d
            left join b.program p
            where (:programId is null or p.id = :programId)
              and (:status is null or b.status = :status)
              and (lower(b.name) like :pattern escape '!'
                or lower(d.name) like :pattern escape '!'
                or lower(p.code) like :pattern escape '!'
                or lower(p.name) like :pattern escape '!')
            """)
    Page<Batch> search(
            @Param("pattern") String pattern,
            @Param("programId") Long programId,
            @Param("status") String status,
            Pageable pageable);
}
