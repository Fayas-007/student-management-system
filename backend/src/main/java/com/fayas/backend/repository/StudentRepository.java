package com.fayas.backend.repository;

import java.util.Collection;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.fayas.backend.entity.Student;

public interface StudentRepository extends JpaRepository<Student, Long> {

    // The attribute paths are loaded in the same query, not one by one for each row.
    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"batch"})
    List<Student> findAll();

    boolean existsByEmail(String email);

    @PlainRead
    @EntityGraph(attributePaths = {"batch"})
    Optional<Student> findByUserId(Long userId);

    Optional<Student> findByEmail(String email);

    // People who made their own account are no students until it is approved.
    @PlainRead
    @EntityGraph(attributePaths = {"batch"})
    @Query("""
            select s from Student s
            left join s.user u
            where u.id is null or u.approved = true
            """)
    List<Student> findAllApproved();

    @PlainRead
    @EntityGraph(attributePaths = {"user"})
    List<Student> findByUserIdIn(Collection<Long> userIds);

    @PlainRead
    @Query("""
            select s.batch.id as id, count(s) as total from Student s
            where s.batch.id in :batchIds group by s.batch.id
            """)
    List<IdCount> countByBatches(@Param("batchIds") Collection<Long> batchIds);

    @PlainRead
    @EntityGraph(attributePaths = {"batch"})
    List<Student> findByBatchId(Long batchId);

    @PlainRead
    @EntityGraph(attributePaths = {"batch"})
    @Query("""
            select s from Student s
            left join s.batch b
            left join s.user u
            where (u.id is null or u.approved = true)
              and (:batchId is null or b.id = :batchId)
              and (:programId is null or b.program.id = :programId)
              and (:noBatch = false or b.id is null)
              and (lower(concat(s.firstName, ' ', s.lastName)) like :pattern escape '!'
                or lower(s.email) like :pattern escape '!'
                or s.phone like :pattern escape '!')
            """)
    Page<Student> search(
            @Param("pattern") String pattern,
            @Param("batchId") Long batchId,
            @Param("programId") Long programId,
            @Param("noBatch") boolean noBatch,
            Pageable pageable);
}
