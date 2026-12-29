package com.fayas.backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fayas.backend.entity.Program;
import com.fayas.backend.entity.StudentProgram;

public interface StudentProgramRepository extends JpaRepository<StudentProgram, Long> {

    // The first program of a student comes first.
    @PlainRead
    @EntityGraph(attributePaths = {"program", "batch"})
    List<StudentProgram> findByStudentIdInOrderById(Collection<Long> studentIds);

    boolean existsByStudentIdAndBatchId(Long studentId, Long batchId);

    boolean existsByProgramId(Long programId);

    // =========================
    // THE BATCH CHANGES OR GOES
    // =========================

    // Students of this batch who are already in the other program, with another row.
    @Query("""
            select count(sp) from StudentProgram sp
            where sp.batch.id = :batchId and exists (
                select other.id from StudentProgram other
                where other.student = sp.student and other.program.id = :programId and other <> sp)
            """)
    long countAlreadyIn(@Param("batchId") Long batchId, @Param("programId") Long programId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update StudentProgram sp set sp.program = :program where sp.batch.id = :batchId")
    void changeProgramOfBatch(@Param("batchId") Long batchId, @Param("program") Program program);

    // Without its batch, such a row would say nothing.
    @Modifying
    @Query("delete from StudentProgram sp where sp.batch.id = :batchId and sp.program is null")
    void deleteWithoutProgram(@Param("batchId") Long batchId);
}
