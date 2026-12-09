package com.fayas.backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.EnrollmentRequest;
import com.fayas.backend.dto.response.EnrollmentResponse;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.UserRepository;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.repository.CourseOfferingRepository;

@Service
public class EnrollmentService {

        private final EnrollmentRepository enrollmentRepository;
        private final StudentRepository studentRepository;
        private final CourseRepository courseRepository;
        private final UserRepository userRepository;
        private final CourseOfferingRepository offeringRepository;

        public EnrollmentService(
                        EnrollmentRepository enrollmentRepository,
                        StudentRepository studentRepository,
                        CourseRepository courseRepository,
                        UserRepository userRepository,
                        CourseOfferingRepository offeringRepository) {

                this.enrollmentRepository = enrollmentRepository;
                this.studentRepository = studentRepository;
                this.courseRepository = courseRepository;
                this.userRepository = userRepository;
                this.offeringRepository = offeringRepository;
        }

        public List<EnrollmentResponse> getAllEnrollments() {

                return enrollmentRepository.findAll()
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        public List<EnrollmentResponse> getEnrollmentsForUser(
                        Authentication authentication) {

                String email = authentication.getName();

                User user = userRepository
                                .findByEmail(email)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "User not found"));

                String role = user.getRole();

                if ("ADMIN".equals(role) || "TEACHER".equals(role)) {
                        return getAllEnrollments();
                }

                Student student = studentRepository
                                .findByUserId(user.getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student profile not found"));

                return enrollmentRepository
                                .findByStudentId(student.getId())
                                .stream()
                                .map(this::toResponse)
                                .toList();
        }

        public EnrollmentResponse getEnrollmentById(Long id) {

                Enrollment enrollment = enrollmentRepository
                                .findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Enrollment not found"));

                return toResponse(enrollment);
        }

        public EnrollmentResponse getEnrollmentByIdForUser(
                        Long id,
                        Authentication authentication) {

                Enrollment enrollment = enrollmentRepository
                                .findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Enrollment not found"));

                String email = authentication.getName();

                User user = userRepository
                                .findByEmail(email)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "User not found"));

                String role = user.getRole();

                if ("ADMIN".equals(role) || "TEACHER".equals(role)) {
                        return toResponse(enrollment);
                }

                Student student = studentRepository
                                .findByUserId(user.getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student profile not found"));

                if (!enrollment.getStudent().getId().equals(student.getId())) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN, "Access denied");
                }

                return toResponse(enrollment);
        }

        public EnrollmentResponse createEnrollment(
                        EnrollmentRequest request) {

                Student student = studentRepository
                                .findById(request.getStudentId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student not found"));

                CourseOffering offering = resolveOffering(request);

                checkDuplicate(student, offering);
                checkOpen(student, offering);

                Enrollment enrollment = new Enrollment();

                enrollment.setStudent(student);
                enrollment.setOffering(offering);
                enrollment.setCourse(offering.getCourse());
                enrollment.setGrade(request.getGrade());

                return toResponse(enrollmentRepository.save(enrollment));
        }

        public EnrollmentResponse updateEnrollment(
                        Long id,
                        EnrollmentRequest request) {

                Enrollment enrollment = enrollmentRepository
                                .findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Enrollment not found"));

                Student student = studentRepository
                                .findById(request.getStudentId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student not found"));

                CourseOffering offering;

                // Editing a grade with the old screen sends only the course id:
                // keep the offering the student is already in.
                if (request.getOfferingId() == null
                                && request.getCourseId() != null
                                && request.getCourseId().equals(enrollment.getCourse().getId())) {
                        offering = enrollment.getOffering();
                } else {
                        offering = resolveOffering(request);
                }

                boolean sameOffering = enrollment.getStudent().getId().equals(student.getId())
                                && enrollment.getOffering().getId().equals(offering.getId());

                boolean sameCourse = enrollment.getStudent().getId().equals(student.getId())
                                && enrollment.getCourse().getId().equals(offering.getCourse().getId());

                if (!sameCourse) {
                        checkDuplicate(student, offering);
                }

                if (!sameOffering) {
                        checkOpen(student, offering);
                }

                enrollment.setStudent(student);
                enrollment.setOffering(offering);
                enrollment.setCourse(offering.getCourse());
                enrollment.setGrade(request.getGrade());

                return toResponse(enrollmentRepository.save(enrollment));
        }

        private CourseOffering resolveOffering(EnrollmentRequest request) {

                if (request.getOfferingId() != null) {
                        return offeringRepository.findById(request.getOfferingId())
                                        .orElseThrow(() -> new ResponseStatusException(
                                                        HttpStatus.NOT_FOUND, "Course offering not found"));
                }

                if (request.getCourseId() == null) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST, "Choose a course");
                }

                return offeringRepository
                                .findFirstByCourseIdOrderByTermStartDateDesc(request.getCourseId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "This course has no offering yet. Create one in Academic setup first."));
        }

        private void checkDuplicate(Student student, CourseOffering offering) {

                if (enrollmentRepository.existsByStudentIdAndCourseId(
                                student.getId(), offering.getCourse().getId())) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Student is already enrolled in this course");
                }
        }

        private void checkOpen(Student student, CourseOffering offering) {

                if ("CLOSED".equals(offering.getStatus())) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "This course offering is closed");
                }

                Batch required = offering.getBatch();

                if (required != null
                                && (student.getBatch() == null
                                                || !student.getBatch().getId().equals(required.getId()))) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "This course is only for batch " + required.getName());
                }

                if (offering.getCapacity() != null
                                && enrollmentRepository.countByOfferingId(offering.getId()) >= offering.getCapacity()) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "This course is full");
                }
        }

        public void deleteEnrollment(Long id) {

                if (!enrollmentRepository.existsById(id)) {
                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND, "Enrollment not found");
                }

                enrollmentRepository.deleteById(id);
        }

        private EnrollmentResponse toResponse(
                        Enrollment enrollment) {

                EnrollmentResponse response = new EnrollmentResponse();

                response.setId(enrollment.getId());
                response.setStudentId(enrollment.getStudent().getId());
                response.setCourseId(enrollment.getCourse().getId());
                response.setEnrolledAt(enrollment.getEnrolledAt());
                response.setGrade(enrollment.getGrade());
                response.setOfferingId(enrollment.getOffering().getId());
                return response;
        }
}