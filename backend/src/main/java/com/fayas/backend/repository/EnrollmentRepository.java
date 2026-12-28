package com.fayas.backend.repository;

import java.util.Set;
import java.util.Collection;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fayas.backend.entity.Enrollment;

public interface EnrollmentRepository
        extends JpaRepository<Enrollment, Long> {

    // The attribute paths are loaded in the same query, not one by one for each row.
    @Override
    @PlainRead
    @EntityGraph(attributePaths = {"student", "course", "offering.term"})
    List<Enrollment> findAll();

    // Which of these students have taken the course, in any term?
    @Query("""
            select e.student.id from Enrollment e
            where e.course.id = :courseId and e.student.id in :studentIds
            """)
    Set<Long> studentsWithCourse(
            @Param("courseId") Long courseId, @Param("studentIds") Collection<Long> studentIds);

    // Same course in the same term, whichever batch the offering is for.
    @Query("""
            select count(e) > 0 from Enrollment e
            where e.student.id = :studentId
              and e.offering.course.id = :courseId
              and e.offering.term.id = :termId
              and (:ignoreId is null or e.id <> :ignoreId)
            """)
    boolean existsInTerm(
            @Param("studentId") Long studentId,
            @Param("courseId") Long courseId,
            @Param("termId") Long termId,
            @Param("ignoreId") Long ignoreId
    );

    // Is a student of this offering also in another offering of the same course
    // in that term?
    @Query("""
            select count(e) > 0 from Enrollment e
            where e.offering.id = :offeringId
              and exists (
                    select 1 from Enrollment other
                    where other.student = e.student
                      and other.offering.id <> :offeringId
                      and other.offering.course = e.offering.course
                      and other.offering.term.id = :termId)
            """)
    boolean existsStudentAlreadyInTerm(
            @Param("offeringId") Long offeringId, @Param("termId") Long termId);

    // Grades that an admin typed in.
    @Query("""
            select count(e) > 0 from Enrollment e
            where e.course.id = :courseId and e.grade is not null and e.grade <> ''
            """)
    boolean existsGradeInCourse(@Param("courseId") Long courseId);

    @PlainRead
    @EntityGraph(attributePaths = {"student", "course", "offering.course", "offering.term", "offering.teacher", "offering.batch"})
    List<Enrollment> findByStudentId(Long studentId);

    void deleteByCourseId(Long courseId);

    @PlainRead
    @EntityGraph(attributePaths = {"student"})
    List<Enrollment> findByOfferingId(Long offeringId);

    boolean existsByStudentIdAndOfferingId(
            Long studentId,
            Long offeringId
    );

    long countByCourseId(Long courseId);

    long countByOfferingId(Long offeringId);

    @PlainRead
    @Query("""
            select e.offering.id as id, count(e) as total from Enrollment e
            where e.offering.id in :offeringIds group by e.offering.id
            """)
    List<IdCount> countByOfferings(@Param("offeringIds") Collection<Long> offeringIds);

    boolean existsByStudentId(Long studentId);

    // A teacher's own offerings only.
    @PlainRead
    @EntityGraph(attributePaths = {"student", "course", "offering.term"})
    List<Enrollment> findByOfferingTeacherUserId(Long userId);

    // teacherUserId and studentId also limit the list to what a user may see.
    @PlainRead
    @EntityGraph(attributePaths = {"student", "course", "offering.term"})
    @Query("""
            select e from Enrollment e
            join e.student s
            join e.course c
            join e.offering o
            join o.term tm
            left join o.teacher t
            where (:teacherUserId is null or t.user.id = :teacherUserId)
              and (:studentId is null or s.id = :studentId)
              and (:offeringId is null or o.id = :offeringId)
              and (:courseId is null or c.id = :courseId)
              and (:termId is null or tm.id = :termId)
              and (lower(concat(s.firstName, ' ', s.lastName)) like :pattern escape '!'
                or lower(s.email) like :pattern escape '!'
                or lower(c.code) like :pattern escape '!'
                or lower(c.name) like :pattern escape '!')
            """)
    Page<Enrollment> search(
            @Param("pattern") String pattern,
            @Param("teacherUserId") Long teacherUserId,
            @Param("studentId") Long studentId,
            @Param("offeringId") Long offeringId,
            @Param("courseId") Long courseId,
            @Param("termId") Long termId,
            Pageable pageable);
}
