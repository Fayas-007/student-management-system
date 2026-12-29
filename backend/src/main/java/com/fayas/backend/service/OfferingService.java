package com.fayas.backend.service;

import java.util.Set;
import org.springframework.data.domain.Page;
import com.fayas.backend.repository.IdCount;
import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.time.LocalDate;
import java.util.Locale;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.StructureRequests.CurriculumOfferingsRequest;
import com.fayas.backend.dto.request.StructureRequests.EnrollBatchRequest;
import com.fayas.backend.dto.request.StructureRequests.OfferingRequest;
import com.fayas.backend.dto.response.StructureResponses.CurriculumOfferingsResponse;
import com.fayas.backend.dto.response.StructureResponses.EnrollBatchResponse;
import com.fayas.backend.dto.response.StructureResponses.MyCourseResponse;
import com.fayas.backend.dto.response.StructureResponses.OfferingResponse;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.FinalResult;
import com.fayas.backend.entity.ProgramCourse;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.FinalResultRepository;
import com.fayas.backend.repository.ProgramCourseRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;
import com.fayas.backend.repository.UserRepository;

@Service
public class OfferingService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);

    private final CourseOfferingRepository offeringRepository;
    private final CourseRepository courseRepository;
    private final TermRepository termRepository;
    private final TeacherRepository teacherRepository;
    private final BatchRepository batchRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final ProgramCourseRepository programCourseRepository;
    private final FinalResultRepository finalResultRepository;
    private final StudentWorkGuard workGuard;

    public OfferingService(
            CourseOfferingRepository offeringRepository,
            CourseRepository courseRepository,
            TermRepository termRepository,
            TeacherRepository teacherRepository,
            BatchRepository batchRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository,
            StudentRepository studentRepository,
            ProgramCourseRepository programCourseRepository,
            FinalResultRepository finalResultRepository,
            StudentWorkGuard workGuard) {

        this.offeringRepository = offeringRepository;
        this.courseRepository = courseRepository;
        this.termRepository = termRepository;
        this.teacherRepository = teacherRepository;
        this.batchRepository = batchRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.programCourseRepository = programCourseRepository;
        this.finalResultRepository = finalResultRepository;
        this.workGuard = workGuard;
    }

    // Admin: all offerings. Teacher: only their own.
    public List<OfferingResponse> getOfferings(Authentication authentication) {

        User user = currentUser(authentication);
        List<CourseOffering> offerings;

        if ("ADMIN".equals(user.getRole())) {
            offerings = offeringRepository.findAll();
        } else if ("TEACHER".equals(user.getRole())) {
            Teacher teacher = teacherRepository.findByUserId(user.getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.FORBIDDEN, "Teacher profile not found"));
            offerings = offeringRepository.findByTeacherId(teacher.getId());
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        Map<Long, Long> enrolled = enrolledIn(offerings);

        return offerings.stream()
                .sorted((a, b) -> b.getTerm().getStartDate().compareTo(a.getTerm().getStartDate()))
                .map(o -> toResponse(o, enrolled))
                .toList();
    }

    private static final Map<String, List<String>> SORT_COLUMNS = Map.of(
            "term", List.of("tm.startDate", "c.code"),
            "course", List.of("c.code", "tm.startDate"),
            "teacher", List.of("t.firstName", "t.lastName", "c.code"),
            "batch", List.of("b.name", "c.code"),
            "status", List.of("o.status", "c.code"));

    // One page. A teacher always gets only their own, whatever they ask for.
    public PageResponse<OfferingResponse> getOfferings(
            Authentication authentication, PageParams params,
            Long termId, Long batchId, Long teacherId, boolean noTeacher, String status) {

        User user = currentUser(authentication);
        Long onlyTeacherId = teacherId;

        if ("TEACHER".equals(user.getRole())) {
            onlyTeacherId = teacherRepository.findByUserId(user.getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.FORBIDDEN, "Teacher profile not found"))
                    .getId();
        } else if (!"ADMIN".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        Page<CourseOffering> page = offeringRepository.search(
                params.pattern(), termId, batchId, onlyTeacherId,
                noTeacher, status, params.toPageable(SORT_COLUMNS, "term", "o.id"));
        Map<Long, Long> enrolled = enrolledIn(page.getContent());

        return PageResponse.of(page, o -> toResponse(o, enrolled));
    }

    // Student: only the offerings they are enrolled in.
    public List<MyCourseResponse> getMyCourses(Authentication authentication) {

        User user = currentUser(authentication);

        Student student = studentRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Student profile not found"));

        // A published result replaces the grade that an admin typed in.
        Map<Long, String> published = new HashMap<>();
        for (FinalResult r : finalResultRepository.findByEnrollmentStudentId(student.getId())) {
            published.put(r.getEnrollment().getId(), r.getGrade());
        }

        List<Enrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());
        Map<Long, Long> enrolled = enrolledIn(
                enrollments.stream().map(Enrollment::getOffering).toList());

        return enrollments.stream()
                .map(e -> new MyCourseResponse(
                        toResponse(e.getOffering(), enrolled),
                        published.getOrDefault(e.getId(), e.getGrade()),
                        e.getEnrolledAt()))
                .toList();
    }

    public OfferingResponse create(OfferingRequest request) {
        CourseOffering offering = new CourseOffering();
        apply(offering, request);
        return toResponse(offeringRepository.save(offering));
    }

    // Admin: one offering for every course the batch's program has in a semester.
    // Courses the batch already has in that term are skipped, so it is safe to
    // run twice. Teachers are chosen afterwards, on each offering.
    @Transactional
    public CurriculumOfferingsResponse createFromCurriculum(CurriculumOfferingsRequest request) {

        Batch batch = batchRepository.findById(request.batchId())
                .orElseThrow(() -> badRequest("Batch not found"));

        Term term = termRepository.findById(request.termId())
                .orElseThrow(() -> badRequest("Term not found"));

        if (batch.getProgram() == null) {
            throw badRequest("Batch " + batch.getName()
                    + " has no program yet. Edit the batch and choose one first.");
        }

        List<ProgramCourse> curriculum = programCourseRepository
                .findByProgramIdAndSemesterOrderByCourseCode(
                        batch.getProgram().getId(), request.semester());

        if (curriculum.isEmpty()) {
            throw badRequest("The curriculum of " + batch.getProgram().getCode()
                    + " has no subjects in semester " + request.semester());
        }

        List<OfferingResponse> created = new ArrayList<>();
        List<String> skipped = new ArrayList<>();

        for (ProgramCourse item : curriculum) {

            Course course = item.getCourse();

            boolean exists = offeringRepository
                    .findByCourseIdAndTermId(course.getId(), term.getId()).stream()
                    .anyMatch(o -> o.getBatch() != null
                            && o.getBatch().getId().equals(batch.getId()));

            if (exists) {
                skipped.add(course.getCode());
                continue;
            }

            created.add(create(new OfferingRequest(
                    course.getId(), term.getId(), null, batch.getId(),
                    null, "OPEN", null, null)));
        }

        return new CurriculumOfferingsResponse(created, skipped);
    }

    public OfferingResponse update(Long id, OfferingRequest request) {
        CourseOffering offering = offeringRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Offering not found"));

        // Published results belong to this course and term.
        if ((!offering.getCourse().getId().equals(request.courseId())
                || !offering.getTerm().getId().equals(request.termId()))
                && finalResultRepository.existsByEnrollmentOfferingId(id)) {

            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "The results of this offering are published, so its subject and term cannot change.");
        }

        // Every enrollment also stores the course.
        if (!offering.getCourse().getId().equals(request.courseId())
                && enrollmentRepository.countByOfferingId(id) > 0) {

            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Students are enrolled in this offering, so its subject cannot change. Create a new offering instead.");
        }

        // The same rule as for one enrollment: a course once per term.
        if (!offering.getTerm().getId().equals(request.termId())
                && enrollmentRepository.existsStudentAlreadyInTerm(id, request.termId())) {

            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A student of this offering is already enrolled in this subject in that term.");
        }

        apply(offering, request);
        return toResponse(offeringRepository.save(offering));
    }

    public void delete(Long id) {

        if (!offeringRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Offering not found");
        }

        if (enrollmentRepository.countByOfferingId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This offering has enrolled students. Remove their enrollments first.");
        }

        workGuard.requireNoWorkInOffering(id);

        offeringRepository.deleteById(id);
    }

    // Admin: enroll every student of a batch into this offering.
    // Students who have taken the course in any term are skipped (a retake is
    // added one by one on the enrollments page), and enrolling
    // stops at the capacity limit.
    @Transactional
    public EnrollBatchResponse enrollBatch(Long offeringId, EnrollBatchRequest request) {

        CourseOffering offering = offeringRepository.findById(offeringId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Offering not found"));

        if ("CLOSED".equals(offering.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "This subject offering is closed");
        }

        Long batchId = request.batchId() != null
                ? request.batchId()
                : (offering.getBatch() == null ? null : offering.getBatch().getId());

        if (batchId == null) {
            throw badRequest("Choose a batch");
        }

        if (offering.getBatch() != null && !offering.getBatch().getId().equals(batchId)) {
            throw badRequest("This subject is only for batch " + offering.getBatch().getName());
        }

        batchRepository.findById(batchId)
                .orElseThrow(() -> badRequest("Batch not found"));

        List<Student> students = studentRepository.findByBatchId(batchId);
        long enrolledCount = enrollmentRepository.countByOfferingId(offeringId);

        int enrolled = 0;
        int alreadyEnrolled = 0;
        int skippedFull = 0;

        Set<Long> haveTakenIt = enrollmentRepository.studentsWithCourse(
                offering.getCourse().getId(), students.stream().map(Student::getId).toList());

        for (Student student : students) {

            if (haveTakenIt.contains(student.getId())) {
                alreadyEnrolled++;
                continue;
            }

            if (offering.getCapacity() != null && enrolledCount >= offering.getCapacity()) {
                skippedFull++;
                continue;
            }

            Enrollment enrollment = new Enrollment();
            enrollment.setStudent(student);
            enrollment.setOffering(offering);
            enrollment.setCourse(offering.getCourse());
            enrollmentRepository.save(enrollment);

            enrolledCount++;
            enrolled++;
        }

        return new EnrollBatchResponse(students.size(), enrolled, alreadyEnrolled, skippedFull);
    }

    private void apply(CourseOffering o, OfferingRequest r) {

        Course course = courseRepository.findById(r.courseId())
                .orElseThrow(() -> badRequest("Subject not found"));

        Term term = termRepository.findById(r.termId())
                .orElseThrow(() -> badRequest("Term not found"));

        Teacher teacher = r.teacherId() == null ? null
                : teacherRepository.findById(r.teacherId())
                        .orElseThrow(() -> badRequest("Teacher not found"));

        Batch batch = r.batchId() == null ? null
                : batchRepository.findById(r.batchId())
                        .orElseThrow(() -> badRequest("Batch not found"));

        // Dates default to the term's dates.
        LocalDate start = r.startDate() != null ? r.startDate() : term.getStartDate();
        LocalDate end = r.endDate() != null ? r.endDate() : term.getEndDate();

        if (!end.isAfter(start)) {
            throw badRequest("End date must be after the start date");
        }

        // An offering from before this rule can still be edited, if its dates and term stay.
        boolean moved = !Objects.equals(o.getStartDate(), start)
                || !Objects.equals(o.getEndDate(), end)
                || !Objects.equals(o.getTerm() == null ? null : o.getTerm().getId(), term.getId());

        if (moved && (start.isBefore(term.getStartDate()) || end.isAfter(term.getEndDate()))) {
            throw badRequest("The dates must be inside the term, " + DAY.format(term.getStartDate())
                    + " to " + DAY.format(term.getEndDate()));
        }

        // Fewer places than students would show "12 of 10 places".
        if (o.getId() != null && r.capacity() != null
                && !r.capacity().equals(o.getCapacity())) {

            long enrolled = enrollmentRepository.countByOfferingId(o.getId());

            if (r.capacity() < enrolled) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "This offering already has " + enrolled + " students, so it needs at least that many places.");
            }
        }

        Long batchId = batch == null ? null : batch.getId();

        offeringRepository.findByCourseIdAndTermId(course.getId(), term.getId()).stream()
                .filter(other -> !Objects.equals(other.getId(), o.getId()))
                .filter(other -> Objects.equals(
                        other.getBatch() == null ? null : other.getBatch().getId(), batchId))
                .findFirst()
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "This subject is already offered in that term for the same batch");
                });

        o.setCourse(course);
        o.setTerm(term);
        o.setTeacher(teacher);
        o.setBatch(batch);
        o.setCapacity(r.capacity());
        o.setStatus(r.status() == null ? "OPEN" : r.status());
        o.setStartDate(start);
        o.setEndDate(end);
    }

    private User currentUser(Authentication authentication) {
        return SignedInUser.of(authentication, userRepository);
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    // Offering id -> number of enrolled students.
    private Map<Long, Long> enrolledIn(List<CourseOffering> offerings) {
        return offerings.isEmpty() ? Map.of()
                : IdCount.toMap(enrollmentRepository.countByOfferings(
                        offerings.stream().map(CourseOffering::getId).toList()));
    }

    private OfferingResponse toResponse(CourseOffering o) {
        return toResponse(o, enrolledIn(List.of(o)));
    }

    private OfferingResponse toResponse(CourseOffering o, Map<Long, Long> enrolled) {

        Course c = o.getCourse();
        Term t = o.getTerm();
        Teacher te = o.getTeacher();
        Batch b = o.getBatch();

        String teacherName = te == null ? null
                : (te.getFirstName() + " " + te.getLastName()).trim();

        Integer weeks = null;
        if (o.getStartDate() != null && o.getEndDate() != null) {
            weeks = (int) Math.ceil(
                    ChronoUnit.DAYS.between(o.getStartDate(), o.getEndDate()) / 7.0);
        }

        return new OfferingResponse(
                o.getId(),
                c.getId(), c.getCode(), c.getName(), c.getCredits(),
                t.getId(), t.getName(),
                te == null ? null : te.getId(), teacherName,
                b == null ? null : b.getId(), b == null ? null : b.getName(),
                o.getCapacity(),
                enrolled.getOrDefault(o.getId(), 0L),
                o.getStatus(),
                o.getStartDate(), o.getEndDate(), weeks);
    }
}