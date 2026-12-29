package com.fayas.backend.service;

import java.util.Map;
import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.CourseRequest;
import com.fayas.backend.dto.response.CourseResponse;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.Department;
import com.fayas.backend.repository.AssessmentMarkRepository;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.FinalResultRepository;
import com.fayas.backend.repository.ProgramCourseRepository;
import com.fayas.backend.repository.SubmissionRepository;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseOfferingRepository offeringRepository;
    private final SubmissionRepository submissionRepository;
    private final ProgramCourseRepository programCourseRepository;
    private final AssessmentMarkRepository assessmentMarkRepository;
    private final FinalResultRepository finalResultRepository;

    public CourseService(
            CourseRepository courseRepository,
            DepartmentRepository departmentRepository,
            EnrollmentRepository enrollmentRepository,
            CourseOfferingRepository offeringRepository,
            SubmissionRepository submissionRepository,
            ProgramCourseRepository programCourseRepository,
            AssessmentMarkRepository assessmentMarkRepository,
            FinalResultRepository finalResultRepository) {

        this.courseRepository = courseRepository;
        this.departmentRepository = departmentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.offeringRepository = offeringRepository;
        this.submissionRepository = submissionRepository;
        this.programCourseRepository = programCourseRepository;
        this.assessmentMarkRepository = assessmentMarkRepository;
        this.finalResultRepository = finalResultRepository;
    }

    public List<CourseResponse> getAllCourses() {

        return courseRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private static final Map<String, List<String>> SORT_COLUMNS = Map.of(
            "code", List.of("c.code"),
            "name", List.of("c.name"),
            "credits", List.of("c.credits", "c.code"),
            "createdAt", List.of("c.createdAt"));

    public PageResponse<CourseResponse> getCourses(PageParams params, Long departmentId) {
        return PageResponse.of(
                courseRepository.search(params.pattern(), departmentId,
                        params.toPageable(SORT_COLUMNS, "code", "c.id")),
                this::toResponse);
    }

    public CourseResponse getCourseById(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subject not found"));

        return toResponse(course);
    }

    public long getEnrollmentCount(Long courseId) {

        if (!courseRepository.existsById(courseId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Subject not found");
        }

        return enrollmentRepository.countByCourseId(courseId);
    }

    public CourseResponse createCourse(CourseRequest request) {

        String code = request.code().trim().toUpperCase();

        if (courseRepository.findByCode(code).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Subject code already exists");
        }

        Department department = departmentRepository
                .findById(request.departmentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found"));

        Course course = new Course();

        course.setDepartment(department);
        course.setCode(code);
        course.setName(request.name().trim());
        course.setDescription(
                request.description() != null
                        ? request.description().trim()
                        : null);
        course.setCredits(request.credits());

        return toResponse(courseRepository.save(course));
    }

    public CourseResponse updateCourse(Long id, CourseRequest request) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subject not found"));

        String code = request.code().trim().toUpperCase();

        if (!code.equals(course.getCode())) {

            if (courseRepository.findByCode(code).isPresent()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Subject code already exists");
            }

            course.setCode(code);
        }

        Department department = departmentRepository
                .findById(request.departmentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found"));

        course.setDepartment(department);
        course.setName(request.name().trim());
        course.setDescription(
                request.description() != null
                        ? request.description().trim()
                        : null);
        course.setCredits(request.credits());

        return toResponse(courseRepository.save(course));
    }

    @Transactional
    public void deleteCourse(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subject not found"));

        // Deleting the offerings would also delete the students' work.
        if (submissionRepository.existsByAssignmentOfferingCourseId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Students have submitted work in this subject, so it cannot be deleted.");
        }

        if (programCourseRepository.existsByCourseId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This subject is in the curriculum of a program. Remove it there first.");
        }

        if (assessmentMarkRepository.existsByAssessmentOfferingCourseId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Students have exam marks in this subject, so it cannot be deleted.");
        }

        // Deleting the enrollments would also delete these grades.
        if (enrollmentRepository.existsGradeInCourse(id)
                || finalResultRepository.existsByEnrollmentOfferingCourseId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Students have grades in this subject, so it cannot be deleted.");
        }

        // Delete all enrollments belonging to this course first
        enrollmentRepository.deleteByCourseId(id);

        // Then its offerings
        offeringRepository.deleteByCourseId(id);

        // Then delete the course
        courseRepository.delete(course);
    }

    private CourseResponse toResponse(Course course) {

        CourseResponse response = new CourseResponse();

        response.setId(course.getId());
        // The database allows a course without a department.
        response.setDepartmentId(
                course.getDepartment() == null ? null : course.getDepartment().getId());
        response.setCode(course.getCode());
        response.setName(course.getName());
        response.setDescription(course.getDescription());
        response.setCredits(course.getCredits());
        response.setCreatedAt(course.getCreatedAt());

        return response;
    }

    
}