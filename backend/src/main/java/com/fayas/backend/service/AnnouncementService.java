package com.fayas.backend.service;

import com.fayas.backend.repository.AnnouncementRepository.TaughtOffering;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.AnnouncementRequests.AnnouncementCreate;
import com.fayas.backend.dto.request.AnnouncementRequests.AnnouncementUpdate;
import com.fayas.backend.dto.response.AnnouncementResponse;
import com.fayas.backend.dto.response.FeedResponse;
import com.fayas.backend.entity.Announcement;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AnnouncementRepository;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.CourseOfferingRepository;

/**
 * Who may do what:
 * - Admin: reads, posts, edits and deletes every announcement.
 * - Teacher: posts to the offerings they teach and to the batches of those
 *   offerings, and changes their own posts there.
 * - Everyone reads what is for everyone, for their offerings or for their batch.
 */
@Service
public class AnnouncementService {

    private final AnnouncementRepository announcements;
    private final CourseOfferingRepository offerings;
    private final BatchRepository batches;
    private final NotificationService notifications;
    private final CourseworkAccess access;

    public AnnouncementService(
            AnnouncementRepository announcements,
            CourseOfferingRepository offerings,
            BatchRepository batches,
            NotificationService notifications,
            CourseworkAccess access) {

        this.announcements = announcements;
        this.offerings = offerings;
        this.batches = batches;
        this.notifications = notifications;
        this.access = access;
    }

    // =========================
    // READ
    // =========================

    @Transactional(readOnly = true)
    public FeedResponse<AnnouncementResponse> getAll(
            Long before, int requestedLimit, Authentication authentication) {

        Viewer viewer = viewer(authentication);
        int limit = FeedResponse.limit(requestedLimit);
        long beforeId = before == null ? Long.MAX_VALUE : before;
        Limit rowLimit = Limit.of(limit + 1);

        List<Announcement> rows = viewer.isAdmin()
                ? announcements.findByIdLessThanOrderByIdDesc(beforeId, rowLimit)
                : announcements.findVisible(
                        viewer.offeringIds(), viewer.batchIds(), beforeId, rowLimit);

        Map<Long, String> names = authorNames(rows);

        return FeedResponse.of(rows, limit, a -> toResponse(a, viewer, names));
    }

    @Transactional(readOnly = true)
    public AnnouncementResponse getOne(Long id, Authentication authentication) {

        Viewer viewer = viewer(authentication);
        Announcement announcement = find(id);

        if (!viewer.canSee(announcement)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "This announcement is not for you");
        }

        return toResponse(announcement, viewer);
    }

    // =========================
    // CREATE, UPDATE, DELETE
    // =========================

    @Transactional
    public AnnouncementResponse create(
            AnnouncementCreate request, Authentication authentication) {

        if (request.offeringId() != null && request.batchId() != null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Choose a subject offering or a batch, not both");
        }

        Viewer viewer = viewer(authentication);

        Announcement announcement = new Announcement();
        announcement.setAuthor(viewer.user());
        announcement.setTitle(request.title().trim());
        announcement.setBody(request.body().trim());

        if (request.offeringId() != null) {
            announcement.setOffering(offerings.findById(request.offeringId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Subject offering not found")));
        }

        if (request.batchId() != null) {
            announcement.setBatch(batches.findById(request.batchId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Batch not found")));
        }

        if (!viewer.canPostTo(announcement)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    announcement.getOffering() != null ? "You do not teach this subject offering"
                            : announcement.getBatch() != null ? "You do not teach this batch"
                            : "Only an admin can post to everyone");
        }

        announcement = announcements.save(announcement);
        notifications.announcementPosted(announcement);

        return toResponse(announcement, viewer);
    }

    @Transactional
    public AnnouncementResponse update(
            Long id, AnnouncementUpdate request, Authentication authentication) {

        Viewer viewer = viewer(authentication);
        Announcement announcement = findEditable(id, viewer);

        announcement.setTitle(request.title().trim());
        announcement.setBody(request.body().trim());
        notifications.announcementChanged(announcement);

        return toResponse(announcement, viewer);
    }

    @Transactional
    public void delete(Long id, Authentication authentication) {

        Announcement announcement = findEditable(id, viewer(authentication));

        notifications.announcementRemoved(announcement);
        announcements.delete(announcement);
    }

    // =========================
    // WHO IS ASKING
    // =========================

    /** The offerings and batches that this user studies in, or teaches. */
    private record Viewer(User user, Set<Long> offeringIds, Set<Long> batchIds) {

        boolean isAdmin() {
            return "ADMIN".equals(user.getRole());
        }

        boolean canSee(Announcement a) {
            return isAdmin() || isForEveryone(a) || isInMyAudience(a);
        }

        boolean canPostTo(Announcement a) {
            return isAdmin() || "TEACHER".equals(user.getRole()) && isInMyAudience(a);
        }

        boolean canEdit(Announcement a) {
            return isAdmin()
                    || a.getAuthor() != null
                    && a.getAuthor().getId().equals(user.getId())
                    && canPostTo(a);
        }

        private boolean isInMyAudience(Announcement a) {
            return a.getOffering() != null && offeringIds.contains(a.getOffering().getId())
                    || a.getBatch() != null && batchIds.contains(a.getBatch().getId());
        }

        private static boolean isForEveryone(Announcement a) {
            return a.getOffering() == null && a.getBatch() == null;
        }
    }

    private Viewer viewer(Authentication authentication) {

        User user = access.currentUser(authentication);
        Set<Long> offeringIds = new HashSet<>();
        Set<Long> batchIds = new HashSet<>();

        if ("TEACHER".equals(user.getRole())) {
            for (TaughtOffering o : announcements.offeringsTaughtBy(user.getId())) {
                offeringIds.add(o.getOfferingId());
                if (o.getBatchId() != null) {
                    batchIds.add(o.getBatchId());
                }
            }
        } else if ("STUDENT".equals(user.getRole())) {
            offeringIds.addAll(announcements.offeringIdsOfStudent(user.getId()));
            batchIds.addAll(announcements.batchIdsOfStudent(user.getId()));
        }

        return new Viewer(user, offeringIds, batchIds);
    }

    // =========================
    // HELPERS
    // =========================

    private Announcement find(Long id) {
        return announcements.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Announcement not found"));
    }

    private Announcement findEditable(Long id, Viewer viewer) {

        Announcement announcement = find(id);

        if (!viewer.canEdit(announcement)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You can only change your own announcements");
        }

        return announcement;
    }

    // User id -> teacher name. An admin has no profile with a name.
    private Map<Long, String> authorNames(List<Announcement> rows) {

        Set<Long> userIds = rows.stream()
                .map(Announcement::getAuthor)
                .filter(Objects::nonNull)
                .map(User::getId)
                .collect(Collectors.toSet());

        Map<Long, String> names = new HashMap<>();

        if (userIds.isEmpty()) {
            return names;
        }

        for (Teacher t : announcements.teachersByUserId(userIds)) {
            names.put(t.getUser().getId(), (t.getFirstName() + " " + t.getLastName()).trim());
        }

        return names;
    }

    private AnnouncementResponse toResponse(Announcement a, Viewer viewer) {
        return toResponse(a, viewer, authorNames(List.of(a)));
    }

    private static AnnouncementResponse toResponse(
            Announcement a, Viewer viewer, Map<Long, String> names) {

        CourseOffering offering = a.getOffering();
        Batch batch = a.getBatch();

        String audience = offering != null
                ? offering.getCourse().getCode() + " " + offering.getCourse().getName()
                        + " (" + offering.getTerm().getName() + ")"
                : batch != null ? "Batch " + batch.getName() : "Everyone";

        String author = a.getAuthor() == null
                ? "Former staff member"
                : names.getOrDefault(a.getAuthor().getId(), "Administration");

        return new AnnouncementResponse(
                a.getId(), a.getTitle(), a.getBody(),
                offering == null ? null : offering.getId(),
                batch == null ? null : batch.getId(),
                audience, author, a.getCreatedAt(), viewer.canEdit(a));
    }
}
