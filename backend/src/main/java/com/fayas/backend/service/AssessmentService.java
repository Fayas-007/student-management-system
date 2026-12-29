package com.fayas.backend.service;

import com.fayas.backend.repository.IdCount;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.AssessmentRequests.AssessmentCreate;
import com.fayas.backend.dto.request.AssessmentRequests.AssessmentDetails;
import com.fayas.backend.dto.request.AssessmentRequests.MarkEntry;
import com.fayas.backend.dto.request.AssessmentRequests.MarksRequest;
import com.fayas.backend.dto.response.ResultResponses.AssessmentResponse;
import com.fayas.backend.dto.response.ResultResponses.StudentMarkResponse;
import com.fayas.backend.entity.Assessment;
import com.fayas.backend.entity.AssessmentMark;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Student;
import com.fayas.backend.repository.AssessmentMarkRepository;
import com.fayas.backend.repository.AssessmentRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.EnrollmentRepository;

/** Exams, quizzes and practicals, and the marks for them. Staff only. */
@Service
public class AssessmentService {

    private final AssessmentRepository assessmentRepository;
    private final AssessmentMarkRepository markRepository;
    private final CourseOfferingRepository offeringRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseworkAccess access;

    public AssessmentService(
            AssessmentRepository assessmentRepository,
            AssessmentMarkRepository markRepository,
            CourseOfferingRepository offeringRepository,
            EnrollmentRepository enrollmentRepository,
            CourseworkAccess access) {

        this.assessmentRepository = assessmentRepository;
        this.markRepository = markRepository;
        this.offeringRepository = offeringRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.access = access;
    }

    // =========================
    // EXAMS
    // =========================

    @Transactional(readOnly = true)
    public List<AssessmentResponse> getAssessments(
            Long offeringId, Authentication authentication) {

        CourseOffering offering = findManagedOffering(offeringId, authentication);

        List<Assessment> assessments =
                assessmentRepository.findByOfferingIdOrderById(offering.getId());
        Map<Long, Long> marked = markedIn(assessments);
        long students = enrollmentRepository.countByOfferingId(offering.getId());

        return assessments.stream()
                .map(a -> toResponse(a, marked, students))
                .toList();
    }

    @Transactional
    public AssessmentResponse create(AssessmentCreate request, Authentication authentication) {

        Assessment assessment = new Assessment();
        assessment.setOffering(findManagedOffering(request.offeringId(), authentication));
        apply(assessment, request.details());

        return toResponse(assessmentRepository.save(assessment));
    }

    @Transactional
    public AssessmentResponse update(
            Long id, AssessmentDetails request, Authentication authentication) {

        Assessment assessment = findManaged(id, authentication);

        if (markRepository.existsByAssessmentIdAndMarksGreaterThan(id, request.maxMarks())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A student already has more marks than this maximum");
        }

        apply(assessment, request);
        return toResponse(assessmentRepository.save(assessment));
    }

    // The database would delete the marks too, so refuse when there are any.
    @Transactional
    public void delete(Long id, Authentication authentication) {

        Assessment assessment = findManaged(id, authentication);

        if (markRepository.existsByAssessmentId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This exam has marks, so it cannot be deleted. To leave it out of the result, set its weight to 0.");
        }

        assessmentRepository.delete(assessment);
    }

    // =========================
    // MARKS
    // =========================

    @Transactional(readOnly = true)
    public List<StudentMarkResponse> getMarks(Long id, Authentication authentication) {
        return marksOf(findManaged(id, authentication));
    }

    // Saves only the students in the request. If one line is wrong, nothing is saved.
    @Transactional
    public List<StudentMarkResponse> saveMarks(
            Long id, MarksRequest request, Authentication authentication) {

        Assessment assessment = findManaged(id, authentication);

        Map<Long, Student> enrolled = new HashMap<>();
        for (Enrollment e : enrollmentRepository.findByOfferingId(assessment.getOffering().getId())) {
            enrolled.put(e.getStudent().getId(), e.getStudent());
        }

        Map<Long, AssessmentMark> existing = marksByStudent(id);
        Set<Long> seen = new HashSet<>();

        for (MarkEntry entry : request.marks()) {

            Student student = enrolled.get(entry.studentId());

            if (student == null) {
                throw badRequest("A student in the list is not enrolled in this offering");
            }

            String name = nameOf(student);

            if (!seen.add(entry.studentId())) {
                throw badRequest(name + " is in the list twice");
            }

            String remarks = entry.remarks() == null || entry.remarks().isBlank()
                    ? null : entry.remarks().trim();

            AssessmentMark mark = existing.get(entry.studentId());

            if (entry.marks() == null) {
                if (remarks != null) {
                    throw badRequest("Enter marks for " + name + ". Use 0 for an absent student.");
                }
                if (mark != null) {
                    markRepository.delete(mark);
                }
                continue;
            }

            if (entry.marks().compareTo(assessment.getMaxMarks()) > 0) {
                throw badRequest("Marks for " + name + " cannot be more than "
                        + assessment.getMaxMarks().stripTrailingZeros().toPlainString());
            }

            if (mark == null) {
                mark = new AssessmentMark();
                mark.setAssessment(assessment);
                mark.setStudent(student);
            }

            mark.setMarks(entry.marks());
            mark.setRemarks(remarks);
            markRepository.save(mark);
        }

        return marksOf(assessment);
    }

    // =========================
    // HELPERS
    // =========================

    private Assessment findManaged(Long id, Authentication authentication) {

        Assessment assessment = assessmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Exam not found"));

        access.checkManages(assessment.getOffering(), access.currentUser(authentication));
        return assessment;
    }

    private CourseOffering findManagedOffering(Long id, Authentication authentication) {

        CourseOffering offering = offeringRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subject offering not found"));

        access.checkManages(offering, access.currentUser(authentication));
        return offering;
    }

    private static void apply(Assessment assessment, AssessmentDetails request) {
        assessment.setTitle(request.title().trim());
        assessment.setKind(request.kind());
        assessment.setMaxMarks(request.maxMarks());
        assessment.setWeightPercent(request.weightPercent());
        assessment.setHeldOn(request.heldOn());
        assessment.setPublished(request.published());
    }

    private Map<Long, AssessmentMark> marksByStudent(Long assessmentId) {
        Map<Long, AssessmentMark> marks = new HashMap<>();
        for (AssessmentMark m : markRepository.findByAssessmentId(assessmentId)) {
            marks.put(m.getStudent().getId(), m);
        }
        return marks;
    }

    // Every enrolled student, with empty marks when nothing was entered.
    private List<StudentMarkResponse> marksOf(Assessment assessment) {

        Map<Long, AssessmentMark> marks = marksByStudent(assessment.getId());

        return enrollmentRepository.findByOfferingId(assessment.getOffering().getId()).stream()
                .map(Enrollment::getStudent)
                .map(s -> {
                    AssessmentMark mark = marks.get(s.getId());
                    return new StudentMarkResponse(
                            s.getId(), nameOf(s), s.getEmail(),
                            mark == null ? null : mark.getMarks(),
                            mark == null ? null : mark.getRemarks());
                })
                .sorted(Comparator.comparing(
                        StudentMarkResponse::studentName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    // Assessment id -> marks of students who are still enrolled.
    private Map<Long, Long> markedIn(List<Assessment> assessments) {
        return IdCount.toMap(markRepository.countEnrolledWithMarks(
                assessments.stream().map(Assessment::getId).toList()));
    }

    private AssessmentResponse toResponse(Assessment a) {
        return toResponse(a, markedIn(List.of(a)),
                enrollmentRepository.countByOfferingId(a.getOffering().getId()));
    }

    private static AssessmentResponse toResponse(
            Assessment a, Map<Long, Long> marked, long students) {
        return new AssessmentResponse(
                a.getId(), a.getOffering().getId(), a.getTitle(), a.getKind(),
                a.getMaxMarks(), a.getWeightPercent(), a.getHeldOn(), a.isPublished(),
                marked.getOrDefault(a.getId(), 0L), students);
    }

    static String nameOf(Student student) {
        return (student.getFirstName() + " " + student.getLastName()).trim();
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
