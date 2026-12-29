package com.fayas.backend.service;

import java.util.stream.Collectors;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.response.ResultResponses.ItemMark;
import com.fayas.backend.dto.response.ResultResponses.MarkState;
import com.fayas.backend.dto.response.ResultResponses.MyExam;
import com.fayas.backend.dto.response.ResultResponses.MyResult;
import com.fayas.backend.dto.response.ResultResponses.MyResultsResponse;
import com.fayas.backend.dto.response.ResultResponses.OfferingResultsResponse;
import com.fayas.backend.dto.response.ResultResponses.PublishedResult;
import com.fayas.backend.dto.response.ResultResponses.ResultItem;
import com.fayas.backend.dto.response.ResultResponses.ResultRow;
import com.fayas.backend.entity.Assessment;
import com.fayas.backend.entity.AssessmentMark;
import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.FinalResult;
import com.fayas.backend.entity.GradeScale;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssessmentMarkRepository;
import com.fayas.backend.repository.AssessmentRepository;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.FinalResultRepository;
import com.fayas.backend.repository.GradeScaleRepository;
import com.fayas.backend.repository.SubmissionRepository;

/**
 * The final result of an offering.
 *
 * total = sum of (marks / maximum marks * weight) over the published or closed
 * assignments and all exams. Items with weight 0 are practice and do not count.
 * The weights must add up to exactly 100 before anything can be published.
 */
@Service
public class ResultService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;
    private final AssessmentRepository assessmentRepository;
    private final AssessmentMarkRepository markRepository;
    private final GradeScaleRepository gradeScaleRepository;
    private final FinalResultRepository resultRepository;
    private final CourseOfferingRepository offeringRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseworkAccess access;
    private final NotificationService notifications;

    public ResultService(
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository,
            AssessmentRepository assessmentRepository,
            AssessmentMarkRepository markRepository,
            GradeScaleRepository gradeScaleRepository,
            FinalResultRepository resultRepository,
            CourseOfferingRepository offeringRepository,
            EnrollmentRepository enrollmentRepository,
            CourseworkAccess access,
            NotificationService notifications) {

        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.assessmentRepository = assessmentRepository;
        this.markRepository = markRepository;
        this.gradeScaleRepository = gradeScaleRepository;
        this.resultRepository = resultRepository;
        this.offeringRepository = offeringRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.access = access;
        this.notifications = notifications;
    }

    // =========================
    // STAFF
    // =========================

    @Transactional(readOnly = true)
    public OfferingResultsResponse getOfferingResults(
            Long offeringId, Authentication authentication) {

        CourseOffering offering = offeringRepository.findById(offeringId)
                .orElseThrow(ResultService::offeringNotFound);
        access.checkManages(offering, access.currentUser(authentication));

        return calculate(offering);
    }

    // Publishing again corrects the results that changed and adds new students.
    @Transactional
    public OfferingResultsResponse publish(Long offeringId, Authentication authentication) {

        User user = access.currentUser(authentication);
        CourseOffering offering = lockManaged(offeringId, user);
        OfferingResultsResponse results = calculate(offering);

        if (!results.problems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, String.join(" ", results.problems()));
        }

        Map<Long, Enrollment> enrollments = new HashMap<>();
        for (Enrollment e : enrollmentRepository.findByOfferingId(offeringId)) {
            enrollments.put(e.getStudent().getId(), e);
        }

        Map<Long, FinalResult> existing = new HashMap<>();
        for (FinalResult r : resultRepository.findByEnrollmentOfferingId(offeringId)) {
            existing.put(r.getEnrollment().getId(), r);
        }

        Teacher publisher = access.teacherOrNull(user);
        List<Enrollment> changed = new ArrayList<>();

        for (ResultRow row : results.rows()) {
            if (row.published() == null || row.outOfDate()) {
                Enrollment enrollment = enrollments.get(row.studentId());
                publishOne(enrollment, existing.get(enrollment.getId()), row, publisher);
                changed.add(enrollment);
            }
        }

        notifications.resultsPublished(offering, changed);

        return calculate(offering);
    }

    // The only place where a student gets a new or corrected result.
    // existing is null for a student whose result is new.
    private void publishOne(
            Enrollment enrollment, FinalResult existing, ResultRow row, Teacher publisher) {

        FinalResult result = existing == null ? new FinalResult() : existing;

        if (existing == null) {
            Integer credits = enrollment.getOffering().getCourse().getCredits();
            result.setEnrollment(enrollment);
            result.setCredits(credits == null ? 0 : credits);
        }

        result.setTotalPercent(row.totalPercent());
        result.setGrade(row.grade());
        result.setGradePoints(row.gradePoints());
        result.setPublishedBy(publisher);
        result.setPublishedAt(OffsetDateTime.now());
        resultRepository.save(result);
    }

    // Takes the results of an offering back, for example after publishing by mistake.
    @Transactional
    public OfferingResultsResponse withdraw(Long offeringId, Authentication authentication) {

        CourseOffering offering = lockManaged(offeringId, access.currentUser(authentication));

        resultRepository.deleteAll(resultRepository.findByEnrollmentOfferingId(offeringId));
        resultRepository.flush();

        return calculate(offering);
    }

    // =========================
    // STUDENT
    // =========================

    @Transactional(readOnly = true)
    public MyResultsResponse getMyResults(Authentication authentication) {

        Student student = access.studentOf(access.currentUser(authentication));
        List<FinalResult> results = resultRepository.findByEnrollmentStudentId(student.getId());
        Gpa gpa = Gpa.of(results);

        List<MyResult> rows = results.stream()
                .sorted(Comparator
                        .comparing((FinalResult r) ->
                                r.getEnrollment().getOffering().getTerm().getStartDate())
                        .reversed()
                        .thenComparing(r -> r.getEnrollment().getOffering().getCourse().getCode()))
                .map(r -> {
                    CourseOffering o = r.getEnrollment().getOffering();
                    return new MyResult(
                            o.getId(), o.getCourse().getCode(), o.getCourse().getName(),
                            o.getTerm().getName(), r.getCredits(), r.getTotalPercent(),
                            r.getGrade(), r.getGradePoints(), r.getPublishedAt(),
                            gpa.counted().contains(r));
                })
                .toList();

        return new MyResultsResponse(gpa.value(), gpa.credits(), rows, examsOf(student));
    }

    // Only exams that the teacher has shown to students.
    private List<MyExam> examsOf(Student student) {

        List<Long> offeringIds = enrollmentRepository.findByStudentId(student.getId()).stream()
                .map(e -> e.getOffering().getId())
                .toList();

        Map<Long, AssessmentMark> marks = new HashMap<>();
        for (AssessmentMark m : markRepository
                .findByStudentIdAndAssessmentPublishedTrue(student.getId())) {
            marks.put(m.getAssessment().getId(), m);
        }

        return assessmentRepository
                .findByOfferingIdInAndPublishedTrueOrderByIdDesc(offeringIds).stream()
                .map(a -> {
                    CourseOffering o = a.getOffering();
                    AssessmentMark mark = marks.get(a.getId());
                    return new MyExam(
                            a.getId(), o.getCourse().getCode(), o.getCourse().getName(),
                            o.getTerm().getName(), a.getTitle(), a.getKind(), a.getHeldOn(),
                            a.getMaxMarks(), a.getWeightPercent(),
                            mark == null ? null : mark.getMarks(),
                            mark == null ? null : mark.getRemarks());
                })
                .toList();
    }

    // =========================
    // CALCULATION
    // =========================

    private OfferingResultsResponse calculate(CourseOffering offering) {

        Long offeringId = offering.getId();
        OffsetDateTime now = OffsetDateTime.now();

        List<Assignment> assignments = assignmentRepository
                .findByOfferingIdInAndStatusNotOrderByDueAtDesc(List.of(offeringId), "DRAFT").stream()
                .filter(a -> a.getWeightPercent().signum() > 0)
                .sorted(Comparator.comparing(Assignment::getDueAt).thenComparing(Assignment::getId))
                .toList();

        List<Assessment> assessments = assessmentRepository
                .findByOfferingIdOrderById(offeringId).stream()
                .filter(a -> a.getWeightPercent().signum() > 0)
                .toList();

        List<ResultItem> items = new ArrayList<>();
        // One map per item: student id -> marks. A student without an entry
        // has the item's "empty" state.
        List<Map<Long, ItemMark>> marks = new ArrayList<>();
        List<ItemMark> empty = new ArrayList<>();

        Map<Long, List<Submission>> submissions = submissionRepository
                .findByAssignmentIdIn(assignments.stream().map(Assignment::getId).toList()).stream()
                .collect(Collectors.groupingBy(s -> s.getAssignment().getId()));

        for (Assignment a : assignments) {

            items.add(new ResultItem(
                    a.getId(), "ASSIGNMENT", a.getTitle(), a.getMaxMarks(), a.getWeightPercent()));

            Map<Long, ItemMark> byStudent = new HashMap<>();
            for (Submission s : submissions.getOrDefault(a.getId(), List.of())) {
                if (s.getMarks() != null) {
                    byStudent.put(s.getStudent().getId(), marked(s.getMarks()));
                } else if ("SUBMITTED".equals(s.getStatus())) {
                    byStudent.put(s.getStudent().getId(), new ItemMark(MarkState.NOT_MARKED, null));
                }
            }
            marks.add(byStudent);

            empty.add(acceptsWork(a, now)
                    ? new ItemMark(MarkState.CAN_SUBMIT, null)
                    : new ItemMark(MarkState.NOT_SUBMITTED, BigDecimal.ZERO));
        }

        Map<Long, Map<Long, ItemMark>> examMarks = new HashMap<>();
        for (AssessmentMark m : markRepository.findByAssessmentOfferingId(offeringId)) {
            examMarks.computeIfAbsent(m.getAssessment().getId(), id -> new HashMap<>())
                    .put(m.getStudent().getId(), marked(m.getMarks()));
        }

        for (Assessment a : assessments) {
            items.add(new ResultItem(
                    a.getId(), a.getKind(), a.getTitle(), a.getMaxMarks(), a.getWeightPercent()));
            marks.add(examMarks.getOrDefault(a.getId(), Map.of()));
            empty.add(new ItemMark(MarkState.NOT_MARKED, null));
        }

        BigDecimal weightTotal = items.stream()
                .map(ResultItem::weightPercent)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean weightsOk = weightTotal.compareTo(HUNDRED) == 0;

        Map<Long, FinalResult> published = new HashMap<>();
        for (FinalResult r : resultRepository.findByEnrollmentOfferingId(offeringId)) {
            published.put(r.getEnrollment().getId(), r);
        }

        List<GradeScale> scale = gradeScaleRepository.findAllByOrderByMinPercentDesc();
        List<ResultRow> rows = new ArrayList<>();

        for (Enrollment e : enrollmentRepository.findByOfferingId(offeringId)) {

            List<ItemMark> own = new ArrayList<>();
            for (int i = 0; i < items.size(); i++) {
                own.add(marks.get(i).getOrDefault(e.getStudent().getId(), empty.get(i)));
            }

            boolean complete = weightsOk && own.stream().allMatch(m -> m.marks() != null);
            rows.add(toRow(e.getStudent(), own,
                    complete ? total(items, own) : null, scale, published.get(e.getId())));
        }

        rows.sort(Comparator.comparing(ResultRow::studentName, String.CASE_INSENSITIVE_ORDER));

        return new OfferingResultsResponse(
                offeringId,
                offering.getCourse().getCode(), offering.getCourse().getName(),
                offering.getTerm().getName(),
                offering.getBatch() == null ? null : offering.getBatch().getName(),
                weightTotal, items, rows,
                problems(items, rows, weightTotal, weightsOk));
    }

    private static ResultRow toRow(
            Student student, List<ItemMark> marks, BigDecimal total,
            List<GradeScale> scale, FinalResult published) {

        GradeScale grade = total == null ? null : gradeFor(total, scale);

        // A result that cannot be worked out any more differs from what was published.
        boolean outOfDate = published != null
                && (total == null
                        || published.getTotalPercent().compareTo(total) != 0
                        || !published.getGrade().equals(grade.getGrade())
                        || published.getGradePoints().compareTo(grade.getGradePoints()) != 0);

        return new ResultRow(
                student.getId(), AssessmentService.nameOf(student), student.getEmail(), marks,
                total,
                grade == null ? null : grade.getGrade(),
                grade == null ? null : grade.getGradePoints(),
                published == null ? null : new PublishedResult(
                        published.getTotalPercent(), published.getGrade(),
                        published.getGradePoints(), published.getPublishedAt()),
                outOfDate);
    }

    // Rounded once, at the end, to 2 decimals.
    private static BigDecimal total(List<ResultItem> items, List<ItemMark> marks) {

        BigDecimal total = BigDecimal.ZERO;

        for (int i = 0; i < items.size(); i++) {
            total = total.add(marks.get(i).marks()
                    .multiply(items.get(i).weightPercent())
                    .divide(items.get(i).maxMarks(), 10, RoundingMode.HALF_UP));
        }

        return total.setScale(2, RoundingMode.HALF_UP);
    }

    // The scale is sorted from the highest grade down.
    private static GradeScale gradeFor(BigDecimal total, List<GradeScale> scale) {
        return scale.stream()
                .filter(g -> total.compareTo(g.getMinPercent()) >= 0)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                        "The grade scale has no grade for " + total + "%"));
    }

    private static List<String> problems(
            List<ResultItem> items, List<ResultRow> rows,
            BigDecimal weightTotal, boolean weightsOk) {

        List<String> problems = new ArrayList<>();

        if (rows.isEmpty()) {
            problems.add("No students are enrolled in this offering.");
        }

        if (!weightsOk) {
            problems.add("The weights add up to "
                    + weightTotal.stripTrailingZeros().toPlainString()
                    + "%, but they must add up to 100%. Draft assignments are not included.");
        }

        for (int i = 0; i < items.size(); i++) {

            int item = i;
            String title = items.get(i).title();
            long notMarked = count(rows, item, MarkState.NOT_MARKED);
            long canSubmit = count(rows, item, MarkState.CAN_SUBMIT);

            if (notMarked > 0) {
                problems.add("\"" + title + "\" has no marks yet for " + students(notMarked) + ".");
            }

            if (canSubmit > 0) {
                problems.add("\"" + title + "\" is still open, and " + students(canSubmit)
                        + " can still submit. Close it or wait for the due date.");
            }
        }

        return problems;
    }

    private static long count(List<ResultRow> rows, int item, MarkState state) {
        return rows.stream().filter(r -> r.marks().get(item).state() == state).count();
    }

    private static String students(long count) {
        return count == 1 ? "1 student" : count + " students";
    }

    // Same rule as SubmissionService.submit.
    private static boolean acceptsWork(Assignment assignment, OffsetDateTime now) {
        return "PUBLISHED".equals(assignment.getStatus())
                && (assignment.isAllowLate() || !now.isAfter(assignment.getDueAt()));
    }

    private static ItemMark marked(BigDecimal marks) {
        return new ItemMark(MarkState.MARKED, marks);
    }

    // =========================
    // HELPERS
    // =========================

    // The lock stops two people from publishing the same offering at once.
    private CourseOffering lockManaged(Long offeringId, User user) {
        CourseOffering offering = offeringRepository.lockById(offeringId)
                .orElseThrow(ResultService::offeringNotFound);
        access.checkManages(offering, user);
        return offering;
    }

    private static ResponseStatusException offeringNotFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Subject offering not found");
    }
}
