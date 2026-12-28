package com.fayas.backend.service;

import com.fayas.backend.entity.CourseOffering;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.response.NotificationResponse;
import com.fayas.backend.dto.response.FeedResponse;
import com.fayas.backend.entity.Announcement;
import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Notification;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.NotificationRepository;

/**
 * The messages behind the bell. Other services call the methods under EVENTS
 * inside their own transaction, so the change and its notification are saved
 * together or not at all.
 */
@Service
public class NotificationService {

    static final String ASSIGNMENT_POSTED = "ASSIGNMENT_POSTED";
    static final String DUE_SOON = "DUE_SOON";
    static final String GRADED = "GRADED";
    static final String RESULT_PUBLISHED = "RESULT_PUBLISHED";
    static final String ANNOUNCEMENT = "ANNOUNCEMENT";
    static final String ACCOUNT_WAITING = "ACCOUNT_WAITING";

    // The job runs once a day. With 24 hours, work due just after the next run
    // would get its reminder only minutes before the deadline.
    private static final int DUE_SOON_HOURS = 48;

    private static final int MAX_TITLE = 200;
    private static final int MAX_BODY = 500;

    private final NotificationRepository notifications;
    private final CourseworkAccess access;
    private final DateTimeFormatter dateFormat;

    public NotificationService(
            NotificationRepository notifications,
            CourseworkAccess access,
            @Value("${app.time-zone}") String timeZone) {

        this.notifications = notifications;
        this.access = access;
        this.dateFormat = DateTimeFormatter
                .ofPattern("EEE d MMM, h:mm a", Locale.ENGLISH)
                .withZone(ZoneId.of(timeZone));
    }

    // =========================
    // THE USER'S OWN LIST
    // =========================

    @Transactional(readOnly = true)
    public FeedResponse<NotificationResponse> getMine(
            Long before, int requestedLimit, boolean unreadOnly, Authentication authentication) {

        int limit = FeedResponse.limit(requestedLimit);

        List<Notification> rows = notifications.findPage(
                userId(authentication),
                before == null ? Long.MAX_VALUE : before,
                unreadOnly,
                Limit.of(limit + 1));

        return FeedResponse.of(rows, limit, NotificationResponse::of);
    }

    public long countUnread(Authentication authentication) {
        return notifications.countByUserIdAndReadAtIsNull(userId(authentication));
    }

    @Transactional
    public void markRead(Long id, Authentication authentication) {

        Long userId = userId(authentication);

        // Someone else's notification looks the same as one that does not exist.
        Notification notification = notifications.findById(id)
                .filter(n -> n.getUserId().equals(userId))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Notification not found"));

        if (notification.getReadAt() == null) {
            notification.setReadAt(OffsetDateTime.now());
        }
    }

    // With a link, only the notifications that open that page.
    @Transactional
    public void markAllRead(String link, Authentication authentication) {

        Long userId = userId(authentication);

        if (link == null) {
            notifications.markAllRead(userId, OffsetDateTime.now());
        } else {
            notifications.markLinkRead(userId, link, OffsetDateTime.now());
        }
    }

    // =========================
    // EVENTS
    // =========================

    /** Students get this once, also when the assignment is closed and opened again. */
    @Transactional
    public void assignmentPosted(Assignment assignment) {
        send(notifications.studentsOfOffering(assignment.getOffering().getId()),
                ASSIGNMENT_POSTED, postedTitle(assignment), dueText(assignment),
                link(assignment), true);
    }

    /** Keeps what was already sent correct after the assignment was edited. */
    @Transactional
    public void assignmentChanged(Assignment assignment, boolean dueDateChanged) {

        if ("DRAFT".equals(assignment.getStatus())) {
            assignmentRemoved(assignment);
            return;
        }

        notifications.changeText(ASSIGNMENT_POSTED, link(assignment),
                shorten(postedTitle(assignment), MAX_TITLE), shorten(dueText(assignment), MAX_BODY));

        // The old reminder shows the old date. The daily job sends a new one.
        if (dueDateChanged) {
            notifications.deleteByTypesAndLink(List.of(DUE_SOON), link(assignment));
        }
    }

    /** The assignment is deleted or a draft again, so students must not see it any more. */
    @Transactional
    public void assignmentRemoved(Assignment assignment) {
        notifications.deleteByTypesAndLink(
                List.of(ASSIGNMENT_POSTED, DUE_SOON), link(assignment));
    }

    /** corrected: the student already had marks and they changed. */
    @Transactional
    public void graded(Submission submission, boolean corrected) {

        Assignment assignment = submission.getAssignment();

        send(userOf(submission.getStudent().getUser()), GRADED,
                (corrected ? "Marks updated: " : "Marked: ") + assignment.getTitle(),
                "You got " + number(submission.getMarks()) + " out of "
                        + number(assignment.getMaxMarks()) + " in "
                        + courseName(assignment.getOffering().getCourse()),
                link(assignment), false);
    }

    /** For the students of an offering whose final result is new or changed. */
    @Transactional
    public void resultsPublished(CourseOffering offering, List<Enrollment> changed) {

        // The id of an account needs no query, also when the account is not loaded.
        List<Long> userIds = changed.stream()
                .flatMap(e -> userOf(e.getStudent().getUser()).stream())
                .toList();

        send(userIds, RESULT_PUBLISHED,
                "Result published: " + courseName(offering.getCourse()),
                "Open Results to see your grade.",
                "/dashboard/results", false);
    }

    @Transactional
    public void announcementPosted(Announcement announcement) {

        Set<Long> userIds = new HashSet<>();

        if (announcement.getOffering() != null) {
            Long offeringId = announcement.getOffering().getId();
            userIds.addAll(notifications.studentsOfOffering(offeringId));
            userIds.addAll(notifications.teacherOfOffering(offeringId));
        } else if (announcement.getBatch() != null) {
            Long batchId = announcement.getBatch().getId();
            userIds.addAll(notifications.studentsOfBatch(batchId));
            userIds.addAll(notifications.teachersOfBatch(batchId));
        } else {
            userIds.addAll(notifications.everyone());
        }

        userIds.remove(announcement.getAuthor().getId());

        send(userIds, ANNOUNCEMENT, announcement.getTitle(), announcement.getBody(),
                link(announcement), false);
    }

    @Transactional
    public void announcementChanged(Announcement announcement) {
        notifications.changeText(ANNOUNCEMENT, link(announcement),
                shorten(announcement.getTitle(), MAX_TITLE),
                shorten(announcement.getBody(), MAX_BODY));
    }

    @Transactional
    public void announcementRemoved(Announcement announcement) {
        notifications.deleteByTypesAndLink(List.of(ANNOUNCEMENT), link(announcement));
    }

    /** Someone made their own account and confirmed the email address. */
    @Transactional
    public void accountWaiting(User user, String name) {
        send(notifications.admins(), ACCOUNT_WAITING,
                "New account: " + name,
                user.getEmail() + " waits for your approval.",
                link(user), false);
    }

    /** Approved or refused, so no administrator has to look at it any more. */
    @Transactional
    public void accountDecided(User user) {
        notifications.deleteByTypesAndLink(List.of(ACCOUNT_WAITING), link(user));
    }

    /**
     * Reminds students who have not handed in work that is due in the next two
     * days. Everyone gets one reminder per assignment, however often this runs.
     */
    @Transactional
    public int sendDueSoon() {

        OffsetDateTime now = OffsetDateTime.now();
        int sent = 0;

        for (Assignment a : notifications.assignmentsDueBetween(
                now, now.plusHours(DUE_SOON_HOURS))) {

            sent += send(
                    notifications.studentsWithoutSubmission(a.getOffering().getId(), a.getId()),
                    DUE_SOON, "Due soon: " + a.getTitle(), dueText(a), link(a), true);
        }

        return sent;
    }

    // =========================
    // HELPERS
    // =========================

    private int send(
            Collection<Long> userIds, String type, String title, String body,
            String link, boolean once) {

        if (userIds.isEmpty()) {
            return 0;
        }

        return notifications.send(userIds, type,
                shorten(title, MAX_TITLE), shorten(body, MAX_BODY), link, once);
    }

    private Long userId(Authentication authentication) {
        return access.currentUser(authentication).getId();
    }

    // A student profile can exist without an account.
    private static List<Long> userOf(User user) {
        return user == null ? List.of() : List.of(user.getId());
    }

    private static String postedTitle(Assignment assignment) {
        return "New assignment: " + assignment.getTitle();
    }

    private String dueText(Assignment assignment) {
        return courseName(assignment.getOffering().getCourse())
                + ", due " + dateFormat.format(assignment.getDueAt())
                        .replace("AM", "am").replace("PM", "pm");
    }

    private static String courseName(Course course) {
        return course.getCode() + " " + course.getName();
    }

    private static String link(Assignment assignment) {
        return "/dashboard/assignments/" + assignment.getId();
    }

    private static String link(Announcement announcement) {
        return "/dashboard/announcements/" + announcement.getId();
    }

    // The id only makes the link different for each person.
    private static String link(User user) {
        return "/dashboard/people?state=waiting&id=" + user.getId();
    }

    private static String number(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }

    private static String shorten(String text, int max) {
        return Objects.requireNonNull(text).length() <= max
                ? text : text.substring(0, max - 3) + "...";
    }
}
