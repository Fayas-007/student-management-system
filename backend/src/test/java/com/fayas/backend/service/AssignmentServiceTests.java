package com.fayas.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.AssignmentRequests.AssignmentCreate;
import com.fayas.backend.dto.request.AssignmentRequests.AssignmentUpdate;
import com.fayas.backend.dto.request.AssignmentRequests.GradeRequest;
import com.fayas.backend.dto.response.AssignmentResponses.AssignmentResponse;
import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.StoredFile;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.SubmissionRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.UserRepository;

/** The rules in AssignmentService, SubmissionService and CourseworkAccess. Uses mocks, so it never opens the database. */
@ExtendWith(MockitoExtension.class)
class AssignmentServiceTests {

    @Mock AssignmentRepository assignments;
    @Mock SubmissionRepository submissions;
    @Mock CourseOfferingRepository offerings;
    @Mock EnrollmentRepository enrollments;
    @Mock UserRepository users;
    @Mock StudentRepository students;
    @Mock TeacherRepository teachers;

    @Mock FileStorageService storage;
    @Mock NotificationService notifications;

    AssignmentService service;
    SubmissionService submissionService;

    Teacher owner;
    Student enrolled;
    CourseOffering offering;
    Assignment assignment;

    final Authentication asOwner = login("owner@test");
    final Authentication asOtherTeacher = login("other@test");
    final Authentication asEnrolled = login("enrolled@test");
    final Authentication asOutsider = login("outsider@test");
    final Authentication asAdmin = login("admin@test");

    @BeforeEach
    void setUp() {
        CourseworkAccess access = new CourseworkAccess(users, teachers, students, enrollments);
        service = new AssignmentService(
                assignments, submissions, offerings, enrollments, storage, access,
                notifications);
        submissionService = new SubmissionService(
                assignments, submissions, enrollments, storage, access, notifications);

        owner = teacher(1L, "owner@test");
        teacher(2L, "other@test");
        enrolled = student(3L, "enrolled@test", "Nimal");
        student(4L, "outsider@test", "Kamal");
        user(5L, "admin@test", "ADMIN");

        Course course = new Course();
        course.setCode("CS101");
        course.setName("Programming");
        Term term = new Term();
        term.setName("2026 S1");

        offering = new CourseOffering();
        offering.setId(10L);
        offering.setCourse(course);
        offering.setTerm(term);
        offering.setTeacher(owner);

        assignment = new Assignment();
        assignment.setId(20L);
        assignment.setOffering(offering);
        assignment.setTitle("Essay");
        assignment.setMaxMarks(BigDecimal.TEN);
        assignment.setDueAt(OffsetDateTime.now().plusDays(1));
        assignment.setStatus("PUBLISHED");

        lenient().when(offerings.findById(10L)).thenReturn(Optional.of(offering));
        lenient().when(assignments.findById(20L)).thenReturn(Optional.of(assignment));
        lenient().when(assignments.save(any())).thenAnswer(i -> i.getArgument(0));
        lenient().when(submissions.save(any())).thenAnswer(i -> i.getArgument(0));
        lenient().when(enrollments.existsByStudentIdAndOfferingId(3L, 10L)).thenReturn(true);
    }

    // ---- teacher ----

    @Test
    void teacherCreatesAssignmentInOwnOffering() {
        var response = service.create(create(10L, "PUBLISHED", 1), asOwner);

        assertThat(response.status()).isEqualTo("PUBLISHED");
        assertThat(response.publishedAt()).isNotNull();
        assertThat(response.offeringId()).isEqualTo(10L);
    }

    @Test
    void draftHasNoPublishedDate() {
        assertThat(service.create(create(10L, "DRAFT", 1), asOwner).publishedAt()).isNull();
    }

    @Test
    void teacherCannotCreateInAnotherTeachersOffering() {
        assertFails(() -> service.create(create(10L, "DRAFT", 1), asOtherTeacher),
                HttpStatus.FORBIDDEN);
        verify(assignments, never()).save(any());
    }

    @Test
    void nobodyTeachesAnOfferingWithoutTeacher() {
        offering.setTeacher(null);
        assertFails(() -> service.create(create(10L, "DRAFT", 1), asOwner), HttpStatus.FORBIDDEN);
    }

    @Test
    void dueDateMustBeInTheFutureOnCreate() {
        assertFails(() -> service.create(create(10L, "DRAFT", -1), asOwner),
                HttpStatus.BAD_REQUEST);
    }

    @Test
    void otherTeacherCannotReadUpdateOrDelete() {
        assertFails(() -> service.getAssignment(20L, asOtherTeacher), HttpStatus.FORBIDDEN);
        assertFails(() -> submissionService.getSubmissions(20L, asOtherTeacher), HttpStatus.FORBIDDEN);
        assertFails(() -> service.update(20L, update("CLOSED"), asOtherTeacher),
                HttpStatus.FORBIDDEN);
        assertFails(() -> service.delete(20L, asOtherTeacher), HttpStatus.FORBIDDEN);
    }

    @Test
    void cannotDeleteOrUnpublishAfterASubmission() {
        when(submissions.countByAssignmentId(20L)).thenReturn(1L);

        assertFails(() -> service.delete(20L, asOwner), HttpStatus.CONFLICT);
        assertFails(() -> service.update(20L, update("DRAFT"), asOwner), HttpStatus.CONFLICT);
        assertThat(service.update(20L, update("CLOSED"), asOwner).status()).isEqualTo("CLOSED");
        verify(assignments, never()).delete(any());
    }

    @Test
    void teacherSeesEveryEnrolledStudentAndWhoSubmitted() {
        Student missing = new Student();
        missing.setId(6L);
        missing.setFirstName("Amal");
        missing.setLastName("Silva");
        when(enrollments.findByOfferingId(10L))
                .thenReturn(List.of(enrollment(enrolled), enrollment(missing)));
        when(submissions.findByAssignmentId(20L)).thenReturn(List.of(submission("Hello")));

        var rows = submissionService.getSubmissions(20L, asOwner);

        assertThat(rows).hasSize(2);
        assertThat(rows.get(0).studentId()).isEqualTo(6L);
        assertThat(rows.get(0).submission()).isNull();
        assertThat(rows.get(1).submission().textAnswer()).isEqualTo("Hello");
    }

    @Test
    void workOfAnUnenrolledStudentIsStillShown() {
        when(enrollments.findByOfferingId(10L)).thenReturn(List.of());
        when(submissions.findByAssignmentId(20L)).thenReturn(List.of(submission("Hello")));

        var rows = submissionService.getSubmissions(20L, asOwner);

        assertThat(rows).hasSize(1);
        assertThat(rows.get(0).enrolled()).isFalse();
    }

    // ---- student ----

    @Test
    void enrolledStudentSubmitsOnTime() {
        var mine = submit("My answer", asEnrolled)
                .mySubmission();

        assertThat(mine.status()).isEqualTo("SUBMITTED");
        assertThat(mine.textAnswer()).isEqualTo("My answer");
        assertThat(mine.late()).isFalse();
    }

    @Test
    void submittingAgainReplacesTheAnswer() {
        Submission existing = submission("Old");
        when(submissions.lockByAssignmentAndStudent(20L, 3L))
                .thenReturn(Optional.of(existing));

        submit("New", asEnrolled);

        verify(submissions).save(existing);
        assertThat(existing.getTextAnswer()).isEqualTo("New");
    }

    @Test
    void gradedWorkCannotBeReplaced() {
        Submission graded = submission("Old");
        graded.setStatus("GRADED");
        when(submissions.lockByAssignmentAndStudent(20L, 3L))
                .thenReturn(Optional.of(graded));

        assertFails(() -> submit(asEnrolled), HttpStatus.CONFLICT);
    }

    @Test
    void studentWhoIsNotEnrolledCannotReadOrSubmit() {
        assertFails(() -> service.getAssignment(20L, asOutsider), HttpStatus.FORBIDDEN);
        assertFails(() -> submit(asOutsider), HttpStatus.FORBIDDEN);
        verify(submissions, never()).save(any());
    }

    @Test
    void draftIsNotFoundForStudents() {
        assignment.setStatus("DRAFT");
        assertFails(() -> service.getAssignment(20L, asEnrolled), HttpStatus.NOT_FOUND);
        assertFails(() -> submit(asEnrolled), HttpStatus.NOT_FOUND);
    }

    @Test
    void closedAssignmentCanBeReadButNotSubmitted() {
        assignment.setStatus("CLOSED");
        assertThat(service.getAssignment(20L, asEnrolled).status()).isEqualTo("CLOSED");
        assertFails(() -> submit(asEnrolled), HttpStatus.CONFLICT);
    }

    @Test
    void lateSubmissionIsRefusedUnlessAllowed() {
        assignment.setDueAt(OffsetDateTime.now().minusMinutes(1));
        assertFails(() -> submit(asEnrolled), HttpStatus.CONFLICT);

        assignment.setAllowLate(true);
        assertThat(submit("Late", asEnrolled)
                .mySubmission().late()).isTrue();
    }

    @Test
    void emptySubmissionIsRefused() {
        assertFails(() -> submit(" ", asEnrolled), HttpStatus.BAD_REQUEST);
    }

    @Test
    void filesThatAreNotKeptAreDeleted() {
        StoredFile kept = file(1L);
        StoredFile dropped = file(2L);
        Submission existing = submission("Old");
        existing.getFiles().addAll(List.of(kept, dropped));
        when(submissions.lockByAssignmentAndStudent(20L, 3L)).thenReturn(Optional.of(existing));

        // 99 is not in this submission, so asking to keep it does nothing.
        submissionService.submit(20L, null, List.of(1L, 99L), List.of(), asEnrolled);

        assertThat(existing.getFiles()).containsExactly(kept);
        verify(storage).delete(dropped);
        verify(storage, never()).delete(kept);
    }

    // ---- marking ----

    @Test
    void teacherGradesAndCorrectsMarks() {
        Submission work = handedIn();

        var graded = submissionService.grade(30L, marks("7.5", work), asOwner);
        assertThat(graded.status()).isEqualTo("GRADED");
        assertThat(graded.feedback()).isEqualTo("Good");
        assertThat(work.getGradedBy()).isEqualTo(owner);

        assertThat(submissionService.grade(30L, marks("8", work), asOwner).marks())
                .isEqualByComparingTo("8");
    }

    @Test
    void marksAboveTheMaximumAreRefused() {
        Submission work = handedIn();
        assertFails(() -> submissionService.grade(30L, marks("10.01", work), asOwner),
                HttpStatus.BAD_REQUEST);
        assertThat(work.getStatus()).isEqualTo("SUBMITTED");
    }

    @Test
    void onlyTheTeacherOfTheOfferingGrades() {
        Submission work = handedIn();
        assertFails(() -> submissionService.grade(30L, marks("5", work), asOtherTeacher),
                HttpStatus.FORBIDDEN);
        assertFails(() -> submissionService.grade(30L, marks("5", work), asEnrolled),
                HttpStatus.FORBIDDEN);
    }

    @Test
    void marksForAnOlderAnswerAreRefused() {
        Submission work = handedIn();
        GradeRequest old = marks("5", work);
        work.setSubmittedAt(work.getSubmittedAt().plusSeconds(1));
        assertFails(() -> submissionService.grade(30L, old, asOwner), HttpStatus.CONFLICT);
    }

    @Test
    void maximumCannotGoBelowGivenMarks() {
        when(submissions.existsByAssignmentIdAndMarksGreaterThan(20L, BigDecimal.TEN))
                .thenReturn(true);
        assertFails(() -> service.update(20L, update("PUBLISHED"), asOwner), HttpStatus.CONFLICT);
    }

    // ---- admin ----

    @Test
    void adminManagesEveryOffering() {
        Submission work = handedIn();

        assertThat(service.create(create(10L, "DRAFT", 1), asAdmin).id()).isNull();
        assertThat(service.update(20L, update("CLOSED"), asAdmin).status()).isEqualTo("CLOSED");
        submissionService.grade(30L, marks("5", work), asAdmin);

        assertThat(work.getStatus()).isEqualTo("GRADED");
        assertThat(work.getGradedBy()).isNull();
    }

    // ---- helpers ----

    private void submit(Authentication who) {
        submit("x", who);
    }

    private AssignmentResponse submit(String answer, Authentication who) {
        return submissionService.submit(20L, answer, List.of(), List.of(), who);
    }

    private static GradeRequest marks(String marks, Submission of) {
        return new GradeRequest(new BigDecimal(marks), "Good", of.getSubmittedAt());
    }

    private Submission handedIn() {
        Submission work = submission("Hello");
        when(submissions.lockById(30L)).thenReturn(Optional.of(work));
        return work;
    }

    private static StoredFile file(Long id) {
        StoredFile file = new StoredFile();
        file.setId(id);
        file.setOriginalName(id + ".pdf");
        file.setSizeBytes(1L);
        return file;
    }

    private static void assertFails(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }

    private static AssignmentCreate create(Long offeringId, String status, int dueInDays) {
        return new AssignmentCreate(offeringId, "Essay", null,
                OffsetDateTime.now().plusDays(dueInDays), BigDecimal.TEN, null, false, status);
    }

    private static AssignmentUpdate update(String status) {
        return new AssignmentUpdate("Essay", null,
                OffsetDateTime.now().plusDays(1), BigDecimal.TEN, null, false, status);
    }

    private static Authentication login(String email) {
        return new UsernamePasswordAuthenticationToken(email, null, List.of());
    }

    private User user(Long id, String email, String role) {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setRole(role);
        lenient().when(users.findByEmail(email)).thenReturn(Optional.of(user));
        return user;
    }

    private Teacher teacher(Long id, String email) {
        Teacher teacher = new Teacher();
        teacher.setId(id);
        teacher.setUser(user(id, email, "TEACHER"));
        lenient().when(teachers.findByUserId(id)).thenReturn(Optional.of(teacher));
        return teacher;
    }

    private Student student(Long id, String email, String firstName) {
        Student student = new Student();
        student.setId(id);
        student.setFirstName(firstName);
        student.setLastName("Perera");
        student.setEmail(email);
        student.setUser(user(id, email, "STUDENT"));
        lenient().when(students.findByUserId(id)).thenReturn(Optional.of(student));
        return student;
    }

    private Enrollment enrollment(Student student) {
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setOffering(offering);
        return enrollment;
    }

    private Submission submission(String answer) {
        Submission submission = new Submission();
        submission.setAssignment(assignment);
        submission.setStudent(enrolled);
        submission.setTextAnswer(answer);
        submission.setStatus("SUBMITTED");
        submission.setSubmittedAt(OffsetDateTime.now());
        return submission;
    }
}
