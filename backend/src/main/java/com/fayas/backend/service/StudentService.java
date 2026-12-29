package com.fayas.backend.service;

import java.util.Map;
import com.fayas.backend.dto.response.StudyResponses.StudentProgramResponse;
import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.StudentRequest;
import com.fayas.backend.dto.response.CourseResponse;
import com.fayas.backend.dto.response.StudentResponse;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.Enrollment;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.UserRepository;

@Service
public class StudentService {

        private final StudentRepository studentRepository;
        private final UserRepository userRepository;
        private final EnrollmentRepository enrollmentRepository;
        private final BatchRepository batchRepository;
        private final StudentWorkGuard workGuard;
        private final StudyService studyService;

        public StudentService(
                        StudentRepository studentRepository,
                        UserRepository userRepository,
                        EnrollmentRepository enrollmentRepository,
                        BatchRepository batchRepository,
                        StudentWorkGuard workGuard,
                        StudyService studyService) {

                this.studentRepository = studentRepository;
                this.userRepository = userRepository;
                this.enrollmentRepository = enrollmentRepository;
                this.batchRepository = batchRepository;
                this.workGuard = workGuard;
                this.studyService = studyService;
        }

        // ============================================================
        // GET ALL STUDENTS
        // ============================================================

        public List<StudentResponse> getAllStudents() {

                return toResponses(studentRepository.findAllApproved());
        }

        // ============================================================
        // ONE PAGE OF STUDENTS
        // ============================================================

        private static final Map<String, List<String>> SORT_COLUMNS = Map.of(
                        "name", List.of("s.firstName", "s.lastName"),
                        "email", List.of("s.email"),
                        "batch", List.of("b.name", "s.firstName"),
                        "createdAt", List.of("s.createdAt"));

        public PageResponse<StudentResponse> getStudents(
                        PageParams params, Long batchId, Long programId, boolean noBatch, boolean noProgram) {

                Page<Student> page = studentRepository.search(
                                params.pattern(), batchId, programId, noBatch, noProgram,
                                params.toPageable(SORT_COLUMNS, "name", "s.id"));

                return new PageResponse<>(toResponses(page.getContent()),
                                page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
        }

        // ============================================================
        // GET LOGGED-IN STUDENT PROFILE
        // ============================================================

        public StudentResponse getMyProfile(
                        Authentication authentication) {

                User user = SignedInUser.of(authentication, userRepository);

                Student student = studentRepository
                                .findByUserId(user.getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student profile not found"));

                return toResponse(student);
        }

        // ============================================================
        // GET LOGGED-IN STUDENT'S COURSES
        // ============================================================

        public List<CourseResponse> getMyCourses(
                        Authentication authentication) {

                User user = SignedInUser.of(authentication, userRepository);

                // Find the Student connected to this User
                Student student = studentRepository
                                .findByUserId(user.getId())
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student profile not found"));

                // Find all enrollments belonging to this student
                List<Enrollment> enrollments = enrollmentRepository.findByStudentId(student.getId());

                // Convert enrolled courses to CourseResponse
                return enrollments
                                .stream()
                                .map(enrollment -> {
                                        Course course = enrollment.getCourse();

                                        if (course == null) {
                                                throw new IllegalStateException("Enrollment has no associated subject");
                                        }

                                        return course;
                                })
                                // A retaken course has several enrollments: list it once.
                                .distinct()
                                .map(this::toCourseResponse)
                                .toList();
        }

        // ============================================================
        // GET STUDENT BY ID
        // ============================================================

        public StudentResponse getStudentById(Long id) {

                Student student = studentRepository
                                .findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student not found"));

                return toResponse(student);
        }

        // ============================================================
        // CREATE STUDENT
        // ============================================================

        public StudentResponse createStudent(
                        StudentRequest request) {

                Student student = new Student();

                student.setFirstName(request.firstName().trim());
                student.setLastName(request.lastName().trim());
                student.setEmail(request.email().trim().toLowerCase());
                student.setPhone(blankToNull(request.phone()));
                student.setDateOfBirth(request.dateOfBirth());
                student.setAddress(blankToNull(request.address()));

                Student savedStudent = studentRepository.save(student);

                return toResponse(savedStudent);
        }

        // ============================================================
        // DELETE STUDENT
        // ============================================================

        public void deleteStudent(Long id) {

                if (!studentRepository.existsById(id)) {
                        throw new ResponseStatusException(
                                        HttpStatus.NOT_FOUND, "Student not found");
                }

                if (enrollmentRepository.existsByStudentId(id)) {
                        throw new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "This student still has enrollments. Remove them first, then delete the student.");
                }

                workGuard.requireNoWorkOfStudent(id, "delete the student");

                studentRepository.deleteById(id);
        }
        // ============================================================
        // SET STUDENT BATCH
        // ============================================================

        @Transactional
        public StudentResponse setBatch(Long studentId, Long batchId) {

                Student student = studentRepository.findById(studentId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Student not found"));

                if (batchId != null) {
                        studyService.moveToBatch(List.of(student), findBatch(batchId));
                } else if (student.getBatch() != null) {
                        studyService.leaveBatch(student, student.getBatch().getId());
                }

                return toResponse(studentRepository.saveAndFlush(student));
        }
        // ============================================================
        // STUDENTS OF ONE BATCH
        // ============================================================

        public List<StudentResponse> getBatchStudents(Long batchId) {

                findBatch(batchId);

                return toResponses(studentRepository.findByBatchId(batchId)
                                .stream()
                                .sorted(Comparator.comparing(
                                                s -> s.getFirstName() + " " + s.getLastName(),
                                                String.CASE_INSENSITIVE_ORDER))
                                .toList());
        }

        // Adds the students to the batch, and moves the ones who are in
        // another batch. All of them or none.
        @Transactional
        public List<StudentResponse> assignToBatch(Long batchId, List<Long> studentIds) {

                Batch batch = findBatch(batchId);

                Set<Long> ids = new HashSet<>(studentIds);
                List<Student> students = studentRepository.findAllById(ids);

                if (students.size() != ids.size()) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_REQUEST,
                                        "One or more students were not found. Nothing was changed.");
                }

                studyService.moveToBatch(students, batch);
                studentRepository.saveAllAndFlush(students);

                return getBatchStudents(batchId);
        }

        @Transactional
        public void removeFromBatch(Long batchId, Long studentId) {

                Student student = studentRepository.findById(studentId)
                                .filter(s -> studyService.leaveBatch(s, batchId))
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "This student is not in this batch"));

                studentRepository.save(student);
        }

        private Batch findBatch(Long id) {

                return batchRepository.findById(id)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Batch not found"));
        }

        private static String blankToNull(String value) {
                return value == null || value.isBlank() ? null : value.trim();
        }

        // ============================================================
        // STUDENT → STUDENT RESPONSE
        // ============================================================

        // The programs of all these students in one query, not one by one.
        private List<StudentResponse> toResponses(List<Student> students) {

                Map<Long, List<StudentProgramResponse>> programs = studyService.programsOf(
                                students.stream().map(Student::getId).toList());

                return students.stream()
                                .map(s -> toResponse(s, programs.getOrDefault(s.getId(), List.of())))
                                .toList();
        }

        // One student, with the past studies.
        private StudentResponse toResponse(Student student) {

                StudentResponse response = toResponses(List.of(student)).get(0);
                response.setPastStudies(studyService.pastStudiesOf(student.getId()));
                return response;
        }

        private static StudentResponse toResponse(
                        Student student, List<StudentProgramResponse> programs) {

                StudentResponse response = new StudentResponse();

                response.setId(student.getId());
                response.setFirstName(student.getFirstName());
                response.setLastName(student.getLastName());
                response.setEmail(student.getEmail());
                response.setPhone(student.getPhone());
                response.setDateOfBirth(student.getDateOfBirth());
                response.setAddress(student.getAddress());
                response.setCreatedAt(student.getCreatedAt());
                if (student.getBatch() != null) {
                        response.setBatchId(student.getBatch().getId());
                        response.setBatchName(student.getBatch().getName());
                }
                response.setPrograms(programs);
                return response;
        }

        // ============================================================
        // COURSE → COURSE RESPONSE
        // ============================================================

        private CourseResponse toCourseResponse(
                        Course course) {

                CourseResponse response = new CourseResponse();

                response.setId(course.getId());
                response.setCode(course.getCode());
                response.setName(course.getName());
                response.setDescription(course.getDescription());
                response.setCredits(course.getCredits());

                if (course.getDepartment() != null) {
                        response.setDepartmentId(
                                        course.getDepartment().getId());
                } else {
                        response.setDepartmentId(null);
                }

                response.setCreatedAt(course.getCreatedAt());

                return response;
        }
}