package com.fayas.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.repository.StudentProgramRepository;
import com.fayas.backend.dto.request.EnrollmentRequest;
import com.fayas.backend.dto.response.EnrollmentResponse;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.GradeScale;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Term;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.FinalResultRepository;
import com.fayas.backend.repository.GradeScaleRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.UserRepository;

// Plain unit tests: no Spring context and no database.
class EnrollmentServiceTest {

    private final EnrollmentRepository enrollments = mock(EnrollmentRepository.class);
    private final StudentRepository students = mock(StudentRepository.class);
    private final CourseOfferingRepository offerings = mock(CourseOfferingRepository.class);

    private final GradeScaleRepository gradeScale = mock(GradeScaleRepository.class);

    private final StudentProgramRepository studentPrograms = mock(StudentProgramRepository.class);

    private final EnrollmentService service = new EnrollmentService(
            enrollments, students, mock(UserRepository.class), offerings,
            mock(FinalResultRepository.class),
            gradeScale,
            studentPrograms);

    private Student student;
    private CourseOffering first;
    private CourseOffering second;

    @BeforeEach
    void setUp() {
        student = new Student();
        student.setId(1L);

        Course course = new Course();
        course.setId(5L);

        first = offering(10L, course, term(100L, "Term 1", 2025));
        second = offering(20L, course, term(200L, "Term 2", 2026));

        when(students.findById(1L)).thenReturn(Optional.of(student));
        when(enrollments.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    @Test
    void usesTheChosenOfferingNotTheLatestTerm() {
        EnrollmentResponse response = service.createEnrollment(request(10L, null));

        assertThat(response.getOfferingId()).isEqualTo(10L);
        assertThat(response.getCourseId()).isEqualTo(5L);
        assertThat(response.getTermName()).isEqualTo("Term 1");
    }

    @Test
    void allowsARetakeInAnotherTerm() {
        when(enrollments.existsInTerm(1L, 5L, 100L, null)).thenReturn(true);

        assertThat(service.createEnrollment(request(20L, null)).getOfferingId()).isEqualTo(20L);
    }

    @Test
    void refusesTheSameCourseTwiceInOneTerm() {
        when(enrollments.existsInTerm(1L, 5L, 100L, null)).thenReturn(true);

        assertRefused(HttpStatus.CONFLICT, () -> service.createEnrollment(request(10L, null)));
    }

    @Test
    void refusesAnUnknownOffering() {
        assertRefused(HttpStatus.NOT_FOUND, () -> service.createEnrollment(request(99L, null)));
    }

    @Test
    void refusesAClosedOffering() {
        first.setStatus("CLOSED");

        assertRefused(HttpStatus.CONFLICT, () -> service.createEnrollment(request(10L, null)));
    }

    @Test
    void refusesAFullOffering() {
        first.setCapacity(1);
        when(enrollments.countByOfferingId(10L)).thenReturn(1L);

        assertRefused(HttpStatus.CONFLICT, () -> service.createEnrollment(request(10L, null)));
    }

    @Test
    void refusesAStudentFromAnotherBatch() {
        Batch batch = new Batch();
        batch.setId(7L);
        batch.setName("24.1");
        first.setBatch(batch);

        assertRefused(HttpStatus.BAD_REQUEST, () -> service.createEnrollment(request(10L, null)));

        // It can be the batch of the second program too.
        when(studentPrograms.existsByStudentIdAndBatchId(1L, 7L)).thenReturn(true);
        assertThat(service.createEnrollment(request(10L, null)).getOfferingId()).isEqualTo(10L);
    }

    @Test
    void canGradeAnEnrollmentInAClosedOffering() {
        GradeScale a = new GradeScale();
        a.setGrade("A");
        when(gradeScale.findAllByOrderByMinPercentDesc()).thenReturn(List.of(a));
        existingEnrollment();
        first.setStatus("CLOSED");

        assertThat(service.updateEnrollment(50L, request(10L, "A")).getGrade()).isEqualTo("A");
    }

    @Test
    void refusesMovingAnEnrollmentIntoATermTheStudentAlreadyHas() {
        existingEnrollment();
        when(enrollments.existsInTerm(1L, 5L, 200L, 50L)).thenReturn(true);

        assertRefused(HttpStatus.CONFLICT, () -> service.updateEnrollment(50L, request(20L, null)));
    }

    private void assertRefused(HttpStatus status, Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(status));
        verify(enrollments, never()).save(any());
    }

    private void existingEnrollment() {
        Enrollment enrollment = new Enrollment();
        enrollment.setId(50L);
        enrollment.setStudent(student);
        enrollment.setOffering(first);
        enrollment.setCourse(first.getCourse());
        when(enrollments.findById(50L)).thenReturn(Optional.of(enrollment));
    }

    private EnrollmentRequest request(Long offeringId, String grade) {
        EnrollmentRequest request = new EnrollmentRequest();
        request.setStudentId(1L);
        request.setOfferingId(offeringId);
        request.setGrade(grade);
        return request;
    }

    private Term term(Long id, String name, int year) {
        Term term = new Term();
        term.setId(id);
        term.setName(name);
        term.setStartDate(LocalDate.of(year, 1, 1));
        term.setEndDate(LocalDate.of(year, 6, 1));
        return term;
    }

    private CourseOffering offering(Long id, Course course, Term term) {
        CourseOffering offering = new CourseOffering();
        offering.setId(id);
        offering.setCourse(course);
        offering.setTerm(term);
        when(offerings.findById(id)).thenReturn(Optional.of(offering));
        return offering;
    }
}
