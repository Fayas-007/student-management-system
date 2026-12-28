package com.fayas.backend.repository;

import java.util.Collection;
import org.springframework.data.jpa.repository.EntityGraph;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fayas.backend.entity.Submission;

import jakarta.persistence.LockModeType;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    Optional<Submission> findByAssignmentIdAndStudentId(Long assignmentId, Long studentId);

    @EntityGraph(attributePaths = {"student"})
    List<Submission> findByAssignmentId(Long assignmentId);

    @EntityGraph(attributePaths = {"student"})
    List<Submission> findByAssignmentIdIn(Collection<Long> assignmentIds);

    List<Submission> findByStudentIdAndAssignmentIdIn(
            Long studentId, Collection<Long> assignmentIds);

    @Query("""
            select s.assignment.id as id, count(s) as total from Submission s
            where s.assignment.id in :assignmentIds group by s.assignment.id
            """)
    List<IdCount> countByAssignments(@Param("assignmentIds") Collection<Long> assignmentIds);

    // Work without marks, oldest first. teacherUserId is null for an admin: all of it.
    @PlainRead
    @Query("""
            select s.id as id, a.id as assignmentId,
                   st.firstName as firstName, st.lastName as lastName,
                   s.submittedAt as submittedAt, s.late as late
            from Submission s
            join s.assignment a
            join a.offering o
            join s.student st
            left join o.teacher t
            where s.status <> 'GRADED'
              and (:teacherUserId is null or t.user.id = :teacherUserId)
            order by s.submittedAt, s.id
            """)
    List<WaitingSubmission> findWaiting(@Param("teacherUserId") Long teacherUserId);

    interface WaitingSubmission {
        Long getId();
        Long getAssignmentId();
        String getFirstName();
        String getLastName();
        OffsetDateTime getSubmittedAt();
        boolean isLate();
    }

    long countByAssignmentId(Long assignmentId);

    boolean existsByAssignmentOfferingCourseId(Long courseId);

    boolean existsByAssignmentOfferingId(Long offeringId);

    boolean existsByStudentId(Long studentId);

    boolean existsByAssignmentIdAndMarksGreaterThan(Long assignmentId, BigDecimal marks);

    // After a later due date, work that is now on time is not late any more.
    @Modifying
    @Query("""
            update Submission s set s.late = false
            where s.assignment.id = :assignmentId and s.late = true and s.submittedAt <= :dueAt
            """)
    void clearLate(@Param("assignmentId") Long assignmentId, @Param("dueAt") OffsetDateTime dueAt);

    // The submission that a file was handed in with.
    Optional<Submission> findByFilesId(Long fileId);

    // The two below lock the row, so that a student cannot replace the work
    // at the same moment as the teacher grades it.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Submission s where s.id = :id")
    Optional<Submission> lockById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select s from Submission s
            where s.assignment.id = :assignmentId and s.student.id = :studentId
            """)
    Optional<Submission> lockByAssignmentAndStudent(
            @Param("assignmentId") Long assignmentId,
            @Param("studentId") Long studentId);
}
