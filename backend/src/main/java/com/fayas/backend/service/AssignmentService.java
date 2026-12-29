package com.fayas.backend.service;

import java.util.HashMap;
import java.util.Map;
import com.fayas.backend.repository.IdCount;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.AssignmentRequests.AssignmentCreate;
import com.fayas.backend.dto.request.AssignmentRequests.AssignmentUpdate;
import com.fayas.backend.dto.response.AssignmentResponses.AssignmentResponse;
import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.StoredFile;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.SubmissionRepository;

/** Assignments and the files attached to them. Submissions are in SubmissionService. */
@Service
public class AssignmentService {

    static final int MAX_FILES = 5;

    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;
    private final CourseOfferingRepository offeringRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final FileStorageService storage;
    private final CourseworkAccess access;
    private final NotificationService notifications;

    public AssignmentService(
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository,
            CourseOfferingRepository offeringRepository,
            EnrollmentRepository enrollmentRepository,
            FileStorageService storage,
            CourseworkAccess access,
            NotificationService notifications) {

        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.offeringRepository = offeringRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.storage = storage;
        this.access = access;
        this.notifications = notifications;
    }

    // =========================
    // READ
    // =========================

    @Transactional(readOnly = true)
    public List<AssignmentResponse> getAssignments(Authentication authentication) {

        User user = access.currentUser(authentication);

        if ("ADMIN".equals(user.getRole())) {
            return toStaffResponses(assignmentRepository.findAllByOrderByDueAtDesc());
        }

        if ("TEACHER".equals(user.getRole())) {
            return toStaffResponses(assignmentRepository
                    .findByOfferingTeacherIdOrderByDueAtDesc(access.teacherOf(user).getId()));
        }

        Student student = access.studentOf(user);

        List<Long> offeringIds = enrollmentRepository.findByStudentId(student.getId()).stream()
                .map(e -> e.getOffering().getId())
                .toList();

        List<Assignment> assignments = assignmentRepository
                .findByOfferingIdInAndStatusNotOrderByDueAtDesc(offeringIds, "DRAFT");

        Map<Long, Submission> mine = new HashMap<>();
        for (Submission s : submissionRepository.findByStudentIdAndAssignmentIdIn(
                student.getId(), assignments.stream().map(Assignment::getId).toList())) {
            mine.put(s.getAssignment().getId(), s);
        }

        return assignments.stream()
                .map(a -> AssignmentResponse.forStudent(a, mine.get(a.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public AssignmentResponse getAssignment(Long id, Authentication authentication) {

        User user = access.currentUser(authentication);
        Assignment assignment = find(id);

        if ("STUDENT".equals(user.getRole())) {
            Student student = access.studentOf(user);
            access.checkStudentCanSee(assignment, student);
            return AssignmentResponse.forStudent(assignment, submissionOf(assignment, student));
        }

        access.checkManages(assignment.getOffering(), user);
        return toStaffResponse(assignment);
    }

    // =========================
    // CREATE, UPDATE, DELETE
    // =========================

    @Transactional
    public AssignmentResponse create(AssignmentCreate request, Authentication authentication) {

        User user = access.currentUser(authentication);

        CourseOffering offering = offeringRepository.findById(request.offeringId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subject offering not found"));

        access.checkManages(offering, user);

        if (!request.dueAt().isAfter(OffsetDateTime.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "The due date must be in the future");
        }

        requireNearDueDate(request.dueAt());

        Assignment assignment = new Assignment();
        assignment.setOffering(offering);
        assignment.setCreatedBy(access.teacherOrNull(user));
        assignment.setTitle(request.title().trim());
        assignment.setDescription(blankToNull(request.description()));
        assignment.setDueAt(request.dueAt());
        assignment.setMaxMarks(request.maxMarks());
        assignment.setWeightPercent(zeroIfNull(request.weightPercent()));
        assignment.setAllowLate(request.allowLate());
        assignment = assignmentRepository.save(assignment);

        if ("PUBLISHED".equals(request.status())) {
            publish(assignment);
        }

        return toStaffResponse(assignment);
    }

    @Transactional
    public AssignmentResponse update(
            Long id, AssignmentUpdate request, Authentication authentication) {

        Assignment assignment = findManaged(id, authentication);

        if ("DRAFT".equals(request.status())
                && submissionRepository.countByAssignmentId(id) > 0) {

            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Students have already submitted, so this cannot go back to draft. Close it instead.");
        }

        if (submissionRepository.existsByAssignmentIdAndMarksGreaterThan(id, request.maxMarks())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A student already has more marks than this maximum");
        }

        boolean dueDateChanged = !request.dueAt().isEqual(assignment.getDueAt());

        if (dueDateChanged) {
            requireNearDueDate(request.dueAt());
        }

        assignment.setTitle(request.title().trim());
        assignment.setDescription(blankToNull(request.description()));
        assignment.setDueAt(request.dueAt());
        assignment.setMaxMarks(request.maxMarks());
        assignment.setWeightPercent(zeroIfNull(request.weightPercent()));
        assignment.setAllowLate(request.allowLate());

        if (!"PUBLISHED".equals(request.status())) {
            assignment.setStatus(request.status());
        } else if (!"PUBLISHED".equals(assignment.getStatus())) {
            publish(assignment);
        }

        if (dueDateChanged) {
            submissionRepository.clearLate(id, request.dueAt());
        }

        notifications.assignmentChanged(assignment, dueDateChanged);

        return toStaffResponse(assignmentRepository.save(assignment));
    }

    // The database would delete the submissions too, so refuse when there are any.
    @Transactional
    public void delete(Long id, Authentication authentication) {

        Assignment assignment = findManaged(id, authentication);

        if (submissionRepository.countByAssignmentId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Students have already submitted to this assignment. Close it instead.");
        }

        List<StoredFile> files = List.copyOf(assignment.getFiles());
        assignment.getFiles().clear();
        files.forEach(storage::delete);
        notifications.assignmentRemoved(assignment);
        assignmentRepository.delete(assignment);
    }

    // The only place where an assignment becomes visible to students.
    // publishedAt is null the first time, and stays the same if it is reopened.
    private void publish(Assignment assignment) {

        assignment.setStatus("PUBLISHED");

        if (assignment.getPublishedAt() == null) {
            assignment.setPublishedAt(OffsetDateTime.now());
        }

        notifications.assignmentPosted(assignment);
    }

    // =========================
    // FILES
    // =========================

    @Transactional
    public AssignmentResponse addFile(
            Long id, MultipartFile upload, Authentication authentication) {

        Assignment assignment = findManaged(id, authentication);

        if (assignment.getFiles().size() >= MAX_FILES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "An assignment can have at most " + MAX_FILES + " files");
        }

        assignment.getFiles().add(storage.store(upload, access.currentUser(authentication)));
        return toStaffResponse(assignment);
    }

    @Transactional
    public AssignmentResponse removeFile(
            Long id, Long fileId, Authentication authentication) {

        Assignment assignment = findManaged(id, authentication);

        StoredFile file = assignment.getFiles().stream()
                .filter(f -> f.getId().equals(fileId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "File not found"));

        assignment.getFiles().remove(file);
        storage.delete(file);
        return toStaffResponse(assignment);
    }

    // =========================
    // HELPERS
    // =========================

    private Assignment find(Long id) {
        return assignmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Assignment not found"));
    }

    private Assignment findManaged(Long id, Authentication authentication) {
        User user = access.currentUser(authentication);
        Assignment assignment = find(id);
        access.checkManages(assignment.getOffering(), user);
        return assignment;
    }

    private Submission submissionOf(Assignment assignment, Student student) {
        return submissionRepository
                .findByAssignmentIdAndStudentId(assignment.getId(), student.getId())
                .orElse(null);
    }

    private List<AssignmentResponse> toStaffResponses(List<Assignment> assignments) {

        Map<Long, Long> submissions = IdCount.toMap(submissionRepository.countByAssignments(
                assignments.stream().map(Assignment::getId).toList()));

        return assignments.stream()
                .map(a -> AssignmentResponse.forStaff(a, submissions.getOrDefault(a.getId(), 0L)))
                .toList();
    }

    private AssignmentResponse toStaffResponse(Assignment a) {
        return AssignmentResponse.forStaff(a, submissionRepository.countByAssignmentId(a.getId()));
    }

    // A due date years away is a mistyped year.
    private static void requireNearDueDate(OffsetDateTime dueAt) {

        OffsetDateTime now = OffsetDateTime.now();

        if (dueAt.isAfter(now.plusYears(2)) || dueAt.isBefore(now.minusYears(2))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "The due date is more than 2 years away. Check the year.");
        }
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
