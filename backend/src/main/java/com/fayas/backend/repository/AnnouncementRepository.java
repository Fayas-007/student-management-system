package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fayas.backend.entity.Announcement;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Teacher;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    @EntityGraph(attributePaths = {"author", "offering.course", "offering.term", "batch"})
    List<Announcement> findByIdLessThanOrderByIdDesc(Long before, Limit limit);

    // The ones for everyone, plus the ones for these offerings and batches.
    @EntityGraph(attributePaths = {"author", "offering.course", "offering.term", "batch"})
    @Query("""
            select a from Announcement a
            where a.id < :before
              and ((a.offering is null and a.batch is null)
                   or a.offering.id in :offeringIds
                   or a.batch.id in :batchIds)
            order by a.id desc
            """)
    List<Announcement> findVisible(
            @Param("offeringIds") Collection<Long> offeringIds,
            @Param("batchIds") Collection<Long> batchIds,
            @Param("before") Long before,
            Limit limit);

    // The batch is null when the offering is for everyone.
    interface TaughtOffering {
        Long getOfferingId();
        Long getBatchId();
    }

    @Query("""
            select o.id as offeringId, b.id as batchId
            from CourseOffering o left join o.batch b
            where o.teacher.user.id = :userId
            """)
    List<TaughtOffering> offeringsTaughtBy(@Param("userId") Long userId);

    @Query("select e.offering.id from Enrollment e where e.student.user.id = :userId")
    List<Long> offeringIdsOfStudent(@Param("userId") Long userId);

    @Query("select sp.batch.id from StudentProgram sp where sp.student.user.id = :userId and sp.batch.id is not null")
    List<Long> batchIdsOfStudent(@Param("userId") Long userId);

    @Query("select t from Teacher t join fetch t.user where t.user.id in :userIds")
    List<Teacher> teachersByUserId(@Param("userIds") Collection<Long> userIds);
}
