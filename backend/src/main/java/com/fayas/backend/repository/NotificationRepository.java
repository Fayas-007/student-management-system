package com.fayas.backend.repository;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // =========================
    // ONE USER'S LIST
    // =========================

    @Query("""
            select n from Notification n
            where n.userId = :userId
              and n.id < :before
              and (:unreadOnly = false or n.readAt is null)
            order by n.id desc
            """)
    List<Notification> findPage(
            @Param("userId") Long userId,
            @Param("before") Long before,
            @Param("unreadOnly") boolean unreadOnly,
            Limit limit);

    @PlainRead
    long countByUserIdAndReadAtIsNull(Long userId);

    @Modifying
    @Query("""
            update Notification n set n.readAt = :now
            where n.userId = :userId and n.readAt is null
            """)
    void markAllRead(@Param("userId") Long userId, @Param("now") OffsetDateTime now);

    @Modifying
    @Query("""
            update Notification n set n.readAt = :now
            where n.userId = :userId and n.link = :link and n.readAt is null
            """)
    void markLinkRead(
            @Param("userId") Long userId,
            @Param("link") String link,
            @Param("now") OffsetDateTime now);

    // =========================
    // SENDING
    // =========================

    // One statement for all receivers. With once = true, a user who already has
    // a notification of this type and link does not get it again.
    @Modifying
    @Query(nativeQuery = true, value = """
            insert into notifications (user_id, type, title, body, link)
            select u.id, :type, :title, :body, :link
            from users u
            where u.id in (:userIds)
              and (:once = false or not exists (
                    select 1 from notifications n
                    where n.user_id = u.id and n.type = :type and n.link = :link))
            """)
    int send(
            @Param("userIds") Collection<Long> userIds,
            @Param("type") String type,
            @Param("title") String title,
            @Param("body") String body,
            @Param("link") String link,
            @Param("once") boolean once);

    @Modifying
    @Query("""
            update Notification n set n.title = :title, n.body = :body
            where n.type = :type and n.link = :link
            """)
    void changeText(
            @Param("type") String type,
            @Param("link") String link,
            @Param("title") String title,
            @Param("body") String body);

    @Modifying
    @Query("delete from Notification n where n.type in :types and n.link = :link")
    void deleteByTypesAndLink(
            @Param("types") Collection<String> types, @Param("link") String link);

    // =========================
    // WHO GETS IT (user ids)
    // =========================

    @Query("""
            select e.student.user.id from Enrollment e
            where e.offering.id = :offeringId
            """)
    List<Long> studentsOfOffering(@Param("offeringId") Long offeringId);

    @Query("select o.teacher.user.id from CourseOffering o where o.id = :offeringId")
    List<Long> teacherOfOffering(@Param("offeringId") Long offeringId);

    @Query("select sp.student.user.id from StudentProgram sp where sp.batch.id = :batchId")
    List<Long> studentsOfBatch(@Param("batchId") Long batchId);

    @Query("select o.teacher.user.id from CourseOffering o where o.batch.id = :batchId")
    List<Long> teachersOfBatch(@Param("batchId") Long batchId);

    @Query("select u.id from User u where u.approved = true")
    List<Long> everyone();

    @Query("select u.id from User u where u.role = 'ADMIN' and u.approved = true")
    List<Long> admins();

    // =========================
    // DUE SOON
    // =========================

    @Query("""
            select a from Assignment a
            where a.status = 'PUBLISHED' and a.dueAt > :from and a.dueAt <= :to
            """)
    List<Assignment> assignmentsDueBetween(
            @Param("from") OffsetDateTime from, @Param("to") OffsetDateTime to);

    @Query("""
            select e.student.user.id from Enrollment e
            where e.offering.id = :offeringId
              and not exists (
                    select 1 from Submission s
                    where s.assignment.id = :assignmentId
                      and s.student.id = e.student.id
                      and s.status <> 'DRAFT')
            """)
    List<Long> studentsWithoutSubmission(
            @Param("offeringId") Long offeringId, @Param("assignmentId") Long assignmentId);
}
