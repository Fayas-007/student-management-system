package com.fayas.backend.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.StructureRequests.OfferingRequest;
import com.fayas.backend.dto.response.StructureResponses.MyCourseResponse;
import com.fayas.backend.dto.response.StructureResponses.OfferingResponse;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;
import com.fayas.backend.repository.UserRepository;

@Service
public class OfferingService {

    private final CourseOfferingRepository offeringRepository;
    private final CourseRepository courseRepository;
    private final TermRepository termRepository;
    private final TeacherRepository teacherRepository;
    private final BatchRepository batchRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;

    public OfferingService(
            CourseOfferingRepository offeringRepository,
            CourseRepository courseRepository,
            TermRepository termRepository,
            TeacherRepository teacherRepository,
            BatchRepository batchRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository,
            StudentRepository studentRepository) {

        this.offeringRepository = offeringRepository;
        this.courseRepository = courseRepository;
        this.termRepository = termRepository;
        this.teacherRepository = teacherRepository;
        this.batchRepository = batchRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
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

        return offerings.stream()
                .sorted((a, b) -> b.getTerm().getStartDate().compareTo(a.getTerm().getStartDate()))
                .map(this::toResponse)
                .toList();
    }

    // Student: only the offerings they are enrolled in.
    public List<MyCourseResponse> getMyCourses(Authentication authentication) {

        User user = currentUser(authentication);

        Student student = studentRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Student profile not found"));

        return enrollmentRepository.findByStudentId(student.getId()).stream()
                .map(e -> new MyCourseResponse(
                        toResponse(e.getOffering()), e.getGrade(), e.getEnrolledAt()))
                .toList();
    }

    public OfferingResponse create(OfferingRequest request) {
        CourseOffering offering = new CourseOffering();
        apply(offering, request);
        return toResponse(offeringRepository.save(offering));
    }

    public OfferingResponse update(Long id, OfferingRequest request) {
        CourseOffering offering = offeringRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Offering not found"));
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

        offeringRepository.deleteById(id);
    }

    private void apply(CourseOffering o, OfferingRequest r) {

        Course course = courseRepository.findById(r.courseId())
                .orElseThrow(() -> badRequest("Course not found"));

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

        Long batchId = batch == null ? null : batch.getId();

        offeringRepository.findByCourseIdAndTermId(course.getId(), term.getId()).stream()
                .filter(other -> !Objects.equals(other.getId(), o.getId()))
                .filter(other -> Objects.equals(
                        other.getBatch() == null ? null : other.getBatch().getId(), batchId))
                .findFirst()
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "This course is already offered in that term for the same batch");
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
        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private OfferingResponse toResponse(CourseOffering o) {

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
                enrollmentRepository.countByOfferingId(o.getId()),
                o.getStatus(),
                o.getStartDate(), o.getEndDate(), weeks);
    }
}