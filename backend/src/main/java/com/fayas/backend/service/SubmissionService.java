package com.fayas.backend.service;

import com.fayas.backend.dto.response.AssignmentResponses.WaitingWorkResponse;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.AssignmentRequests.GradeRequest;
import com.fayas.backend.dto.response.AssignmentResponses.AssignmentResponse;
import com.fayas.backend.dto.response.AssignmentResponses.StudentSubmissionResponse;
import com.fayas.backend.dto.response.AssignmentResponses.SubmissionResponse;
import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.StoredFile;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.SubmissionRepository;

/** Handing in work, and marking it. */
@Service
public class SubmissionService {

    static final int MAX_FILES = 5;
    private static final int MAX_TEXT = 50_000;

    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final FileStorageService storage;
    private final CourseworkAccess access;
    private final NotificationService notifications;

    public SubmissionService(
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository,
            EnrollmentRepository enrollmentRepository,
            FileStorageService storage,
            CourseworkAccess access,
            NotificationService notifications) {

        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.storage = storage;
        this.access = access;
        this.notifications = notifications;
    }

    // =========================
    // STUDENT
    // =========================

    /**
     * Hands in text, files or both. Submitting again replaces the old answer:
     * keepFileIds says which of the earlier files stay.
     */
    @Transactional
    public AssignmentResponse submit(
            Long assignmentId, String text, List<Long> keepFileIds,
            List<MultipartFile> newFiles, Authentication authentication) {

        User user = access.currentUser(authentication);
        Student student = access.studentOf(user);
        Assignment assignment = findAssignment(assignmentId);
        access.checkStudentCanSee(assignment, student);

        if (!"PUBLISHED".equals(assignment.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "This assignment is closed");
        }

        OffsetDateTime now = OffsetDateTime.now();
        boolean late = now.isAfter(assignment.getDueAt());

        if (late && !assignment.isAllowLate()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "The due date has passed");
        }

        Submission submission = submissionRepository
                .lockByAssignmentAndStudent(assignmentId, student.getId())
                .orElse(null);

        if (submission == null) {
            submission = new Submission();
            submission.setAssignment(assignment);
            submission.setStudent(student);
        } else if ("GRADED".equals(submission.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Your work has already been graded");
        }

        // Only files that are already in this submission can be kept.
        List<StoredFile> removed = submission.getFiles().stream()
                .filter(f -> !keepFileIds.contains(f.getId()))
                .toList();

        String answer = text == null || text.isBlank() ? null : text;
        int fileCount = submission.getFiles().size() - removed.size() + newFiles.size();

        if (answer == null && fileCount == 0) {
            throw badRequest("Write an answer or add a file");
        }

        if (answer != null && answer.length() > MAX_TEXT) {
            throw badRequest("The answer can have at most " + MAX_TEXT + " characters");
        }

        if (fileCount > MAX_FILES) {
            throw badRequest("You can hand in at most " + MAX_FILES + " files");
        }

        submission.getFiles().removeAll(removed);
        removed.forEach(storage::delete);

        for (MultipartFile file : newFiles) {
            submission.getFiles().add(storage.store(file, user));
        }

        submission.setTextAnswer(answer);
        submission.setStatus("SUBMITTED");
        submission.setSubmittedAt(now);
        submission.setLate(late);

        return AssignmentResponse.forStudent(assignment, submissionRepository.save(submission));
    }

    // =========================
    // STAFF
    // =========================

    // What waits for marks. A teacher gets the work of their own offerings.
    public List<WaitingWorkResponse> getWaiting(Authentication authentication) {

        User user = access.currentUser(authentication);

        return submissionRepository
                .findWaiting("ADMIN".equals(user.getRole()) ? null : user.getId()).stream()
                .map(s -> new WaitingWorkResponse(
                        s.getId(), s.getAssignmentId(),
                        (s.getFirstName() + " " + s.getLastName()).trim(),
                        s.getSubmittedAt(), s.isLate()))
                .toList();
    }

    // Every enrolled student, plus anyone who submitted and was unenrolled later.
    @Transactional(readOnly = true)
    public List<StudentSubmissionResponse> getSubmissions(
            Long assignmentId, Authentication authentication) {

        User user = access.currentUser(authentication);
        Assignment assignment = findAssignment(assignmentId);
        access.checkManages(assignment.getOffering(), user);

        Map<Long, Submission> byStudent = new HashMap<>();
        for (Submission s : submissionRepository.findByAssignmentId(assignmentId)) {
            byStudent.put(s.getStudent().getId(), s);
        }

        List<StudentSubmissionResponse> rows = new ArrayList<>();

        for (Enrollment e : enrollmentRepository.findByOfferingId(assignment.getOffering().getId())) {
            rows.add(toRow(e.getStudent(), true, byStudent.remove(e.getStudent().getId())));
        }

        for (Submission s : byStudent.values()) {
            rows.add(toRow(s.getStudent(), false, s));
        }

        rows.sort(Comparator.comparing(
                StudentSubmissionResponse::studentName, String.CASE_INSENSITIVE_ORDER));

        return rows;
    }

    // The only place where marks are given. Grading again corrects the marks.
    @Transactional
    public SubmissionResponse grade(
            Long submissionId, GradeRequest request, Authentication authentication) {

        User user = access.currentUser(authentication);

        Submission submission = submissionRepository.lockById(submissionId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Submission not found"));

        access.checkManages(submission.getAssignment().getOffering(), user);

        if (!request.submittedAt().isEqual(submission.getSubmittedAt())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "The student submitted again. Reload the page to see the new answer.");
        }

        if (request.marks().compareTo(submission.getAssignment().getMaxMarks()) > 0) {
            throw badRequest("Marks cannot be more than "
                    + submission.getAssignment().getMaxMarks().stripTrailingZeros().toPlainString());
        }

        String feedback = request.feedback() == null || request.feedback().isBlank()
                ? null : request.feedback().trim();

        boolean corrected = "GRADED".equals(submission.getStatus());
        boolean changed = !corrected
                || request.marks().compareTo(submission.getMarks()) != 0
                || !Objects.equals(feedback, submission.getFeedback());

        submission.setMarks(request.marks());
        submission.setFeedback(feedback);
        submission.setStatus("GRADED");
        submission.setGradedBy(access.teacherOrNull(user));
        submission.setGradedAt(OffsetDateTime.now());

        // Saving the same marks again is not news.
        if (changed) {
            notifications.graded(submission, corrected);
        }

        return SubmissionResponse.of(submissionRepository.save(submission));
    }

    // =========================
    // HELPERS
    // =========================

    private Assignment findAssignment(Long id) {
        return assignmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Assignment not found"));
    }

    private static StudentSubmissionResponse toRow(
            Student student, boolean enrolled, Submission submission) {

        return new StudentSubmissionResponse(
                student.getId(),
                (student.getFirstName() + " " + student.getLastName()).trim(),
                student.getEmail(),
                enrolled,
                SubmissionResponse.of(submission));
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
