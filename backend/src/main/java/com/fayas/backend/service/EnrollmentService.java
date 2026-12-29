package com.fayas.backend.service;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import com.fayas.backend.repository.StudentProgramRepository;
import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import com.fayas.backend.entity.Teacher;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.EnrollmentRequest;
import com.fayas.backend.dto.response.EnrollmentResponse;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.FinalResult;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.FinalResultRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.UserRepository;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.entity.GradeScale;
import com.fayas.backend.repository.GradeScaleRepository;

@Service
public class EnrollmentService {

        private final EnrollmentRepository enrollmentRepository;
        private final StudentRepository studentRepository;
        private final UserRepository userRepository;
        private final CourseOfferingRepository offeringRepository;
        private final FinalResultRepository finalResultRepository;
        private final GradeScaleRepository gradeScaleRepository;
        private final StudentProgramRepository studentProgramRepository;

        public EnrollmentService(
                        EnrollmentRepository enrollmentRepository,
                        StudentRepository studentRepository,
                        UserRepository userRepository,
                        CourseOfferingRepository offeringRepository,
                        FinalResultRepository finalResultRepository,
                        GradeScaleRepository gradeScaleRepository,
                        StudentProgramRepository studentProgramRepository) {

                this.enrollmentRepository = enrollmentRepository;
                this.studentRepository = studentRepository;
                this.userRepository = userRepository;
                this.offeringRepository = offeringRepository;
                this.finalResultRepository = finalResultRepository;
                this.gradeScaleRepository = gradeScaleRepository;
                this.studentProgramRepository = studentProgramRepository;
        }

        public List<EnrollmentResponse> getAllEnrollments() {

                return toResponses(enrollmentRepository.findAll(), finalResultRepository.findAll());
        }

        public List<EnrollmentResponse> getEnrollmentsForUser(
                        Authentication authentication) {

                User user = SignedInUser.of(authentication, userRepository);

                String role = user.getRole();

                if ("ADMIN".equals(role)) {
                        return getAllEnrollments();
                }

                // A teacher sees only their own offerings.
                if ("TEACHER".equals(role)) {
                        return toResponses(
                                        enrollmentRepository.findByOfferingTeacherUserId(user.getId()),
                                        finalResultRepository.findByEnrollmentOfferingTeacherUserId(user.getId()));
                }

                Student student = studentRepository
                                .findByUserId(user.getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student profile not found"));

                return toResponses(
                                enrollmentRepository.findByStudentId(student.getId()),
                                finalResultRepository.findByEnrollmentStudentId(student.getId()));
        }

        private static final Map<String, List<String>> SORT_COLUMNS = Map.of(
                        "student", List.of("s.firstName", "s.lastName"),
                        "course", List.of("c.code", "s.firstName"),
                        "term", List.of("tm.startDate", "c.code"),
                        "enrolledAt", List.of("e.enrolledAt"));

        // One page of what the logged-in user may see.
        public PageResponse<EnrollmentResponse> getEnrollments(
                        Authentication authentication, PageParams params,
                        Long studentId, Long offeringId, Long courseId, Long termId) {

                User user = SignedInUser.of(authentication, userRepository);

                Long teacherUserId = null;
                Long onlyStudentId = studentId;

                if ("TEACHER".equals(user.getRole())) {
                        teacherUserId = user.getId();
                } else if (!"ADMIN".equals(user.getRole())) {
                        // A student gets their own rows, whatever they ask for.
                        onlyStudentId = studentRepository
                                        .findByUserId(user.getId())
                                        .orElseThrow(() -> new ResponseStatusException(
                                                        HttpStatus.NOT_FOUND, "Student profile not found"))
                                        .getId();
                }

                Page<Enrollment> page = enrollmentRepository.search(
                                params.pattern(), teacherUserId, onlyStudentId,
                                offeringId, courseId, termId,
                                params.toPageable(SORT_COLUMNS, "student", "e.id"));

                Map<Long, String> published = publishedGrades(finalResultRepository.findByEnrollmentIdIn(
                                page.getContent().stream().map(Enrollment::getId).toList()));

                return PageResponse.of(page, e -> toResponse(e, published.get(e.getId())));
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

                User user = SignedInUser.of(authentication, userRepository);

                String role = user.getRole();

                if ("ADMIN".equals(role)) {
                        return toResponse(enrollment);
                }

                if ("TEACHER".equals(role)) {

                        Teacher teacher = enrollment.getOffering().getTeacher();

                        if (teacher == null || !teacher.getUser().getId().equals(user.getId())) {
                                throw new ResponseStatusException(
                                                HttpStatus.FORBIDDEN, "This is not your subject offering");
                        }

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

                CourseOffering offering = findOffering(request.getOfferingId());

                checkDuplicate(student, offering, null);
                checkOpen(student, offering);

                Enrollment enrollment = new Enrollment();

                enrollment.setStudent(student);
                enrollment.setOffering(offering);
                enrollment.setCourse(offering.getCourse());
                enrollment.setGrade(checkedGrade(request.getGrade(), null));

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

                CourseOffering offering = findOffering(request.getOfferingId());

                boolean unchanged = enrollment.getStudent().getId().equals(student.getId())
                                && enrollment.getOffering().getId().equals(offering.getId());

                // A published grade comes from the marks, so it is not typed in here.
                FinalResult result = finalResultRepository.findByEnrollmentId(id).orElse(null);

                if (result != null) {
                        if (!unchanged || !Objects.equals(result.getGrade(), request.getGrade())) {
                                throw resultIsPublished();
                        }
                        return toResponse(enrollment);
                }

                // Changing only the grade must work even if the offering is now
                // full or closed.
                if (!unchanged) {
                        checkDuplicate(student, offering, enrollment.getId());
                        checkOpen(student, offering);
                }

                enrollment.setStudent(student);
                enrollment.setOffering(offering);
                enrollment.setCourse(offering.getCourse());
                enrollment.setGrade(checkedGrade(request.getGrade(), enrollment.getGrade()));

                return toResponse(enrollmentRepository.save(enrollment));
        }

        // Only grades of the grade scale. An older grade that is not in it can stay.
        private String checkedGrade(String grade, String before) {

                if (grade == null || grade.isBlank()) {
                        return null;
                }

                if (grade.equals(before)) {
                        return before;
                }

                String typed = grade.trim();
                List<String> scale = gradeScaleRepository.findAllByOrderByMinPercentDesc().stream()
                                .map(GradeScale::getGrade)
                                .toList();

                return scale.stream()
                                .filter(typed::equalsIgnoreCase)
                                .findFirst()
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "Choose a grade of the grade scale: " + String.join(", ", scale)));
        }

        private CourseOffering findOffering(Long offeringId) {

                return offeringRepository.findById(offeringId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Subject offering not found"));
        }

        // A student can retake a course in another term, but cannot be in the
        // same course twice in one term. ignoreId is the enrollment being edited.
        private void checkDuplicate(Student student, CourseOffering offering, Long ignoreId) {

                if (enrollmentRepository.existsInTerm(
                                student.getId(),
                                offering.getCourse().getId(),
                                offering.getTerm().getId(),
                                ignoreId)) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Student is already enrolled in this subject for "
                                                        + offering.getTerm().getName());
                }
        }

        private void checkOpen(Student student, CourseOffering offering) {

                if ("CLOSED".equals(offering.getStatus())) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "This subject offering is closed");
                }

                Batch required = offering.getBatch();

                if (required != null
                                && !studentProgramRepository.existsByStudentIdAndBatchId(
                                                student.getId(), required.getId())) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "This subject is only for batch " + required.getName());
                }

                if (offering.getCapacity() != null
                                && enrollmentRepository.countByOfferingId(offering.getId()) >= offering.getCapacity()) {

                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT, "This subject is full");
                }
        }

        public void deleteEnrollment(Long id) {

                if (!enrollmentRepository.existsById(id)) {
                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND, "Enrollment not found");
                }

                // The database would delete the published result too.
                if (finalResultRepository.existsByEnrollmentId(id)) {
                        throw resultIsPublished();
                }

                enrollmentRepository.deleteById(id);
        }

        private static ResponseStatusException resultIsPublished() {
                return new ResponseStatusException(HttpStatus.CONFLICT,
                                "The result of this enrollment is published. "
                                                + "Withdraw the results of the offering first.");
        }

        private List<EnrollmentResponse> toResponses(
                        List<Enrollment> enrollments, List<FinalResult> results) {

                Map<Long, String> published = publishedGrades(results);

                return enrollments.stream()
                                .map(e -> toResponse(e, published.get(e.getId())))
                                .toList();
        }

        // Enrollment id -> grade.
        private static Map<Long, String> publishedGrades(List<FinalResult> results) {
                Map<Long, String> grades = new HashMap<>();
                results.forEach(r -> grades.put(r.getEnrollment().getId(), r.getGrade()));
                return grades;
        }

        private EnrollmentResponse toResponse(Enrollment enrollment) {
                return toResponse(enrollment,
                                finalResultRepository.findByEnrollmentId(enrollment.getId())
                                                .map(FinalResult::getGrade)
                                                .orElse(null));
        }

        // A published result replaces the grade that an admin typed in.
        private EnrollmentResponse toResponse(
                        Enrollment enrollment, String publishedGrade) {

                EnrollmentResponse response = new EnrollmentResponse();

                response.setId(enrollment.getId());
                response.setStudentId(enrollment.getStudent().getId());
                response.setStudentName((enrollment.getStudent().getFirstName() + " "
                                + enrollment.getStudent().getLastName()).trim());
                response.setStudentEmail(enrollment.getStudent().getEmail());
                response.setCourseId(enrollment.getCourse().getId());
                response.setCourseCode(enrollment.getCourse().getCode());
                response.setCourseName(enrollment.getCourse().getName());
                response.setEnrolledAt(enrollment.getEnrolledAt());
                response.setGrade(publishedGrade != null ? publishedGrade : enrollment.getGrade());
                response.setOfferingId(enrollment.getOffering().getId());
                response.setTermName(enrollment.getOffering().getTerm().getName());
                response.setTermStartDate(enrollment.getOffering().getTerm().getStartDate());
                return response;
        }
}