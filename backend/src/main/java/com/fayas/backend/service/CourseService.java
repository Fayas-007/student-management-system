package com.fayas.backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.CourseRequest;
import com.fayas.backend.dto.response.CourseResponse;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.Department;
import com.fayas.backend.repository.CourseOfferingRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.EnrollmentRepository;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final DepartmentRepository departmentRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseOfferingRepository offeringRepository;

    public CourseService(
            CourseRepository courseRepository,
            DepartmentRepository departmentRepository,
            EnrollmentRepository enrollmentRepository,
            CourseOfferingRepository offeringRepository) {

        this.courseRepository = courseRepository;
        this.departmentRepository = departmentRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.offeringRepository = offeringRepository;
    }

    public List<CourseResponse> getAllCourses() {

        return courseRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public CourseResponse getCourseById(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Course not found"));

        return toResponse(course);
    }

    public long getEnrollmentCount(Long courseId) {

        if (!courseRepository.existsById(courseId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Course not found");
        }

        return enrollmentRepository.countByCourseId(courseId);
    }

    public CourseResponse createCourse(CourseRequest request) {

        validate(request);

        String code = request.getCode().trim().toUpperCase();

        if (courseRepository.findByCode(code).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Course code already exists");
        }

        Department department = departmentRepository
                .findById(request.getDepartmentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found"));

        Course course = new Course();

        course.setDepartment(department);
        course.setCode(code);
        course.setName(request.getName().trim());
        course.setDescription(
                request.getDescription() != null
                        ? request.getDescription().trim()
                        : null);
        course.setCredits(request.getCredits());

        return toResponse(courseRepository.save(course));
    }

    public CourseResponse updateCourse(Long id, CourseRequest request) {

        validate(request);

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Course not found"));

        String code = request.getCode().trim().toUpperCase();

        if (!code.equals(course.getCode())) {

            if (courseRepository.findByCode(code).isPresent()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Course code already exists");
            }

            course.setCode(code);
        }

        Department department = departmentRepository
                .findById(request.getDepartmentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found"));

        course.setDepartment(department);
        course.setName(request.getName().trim());
        course.setDescription(
                request.getDescription() != null
                        ? request.getDescription().trim()
                        : null);
        course.setCredits(request.getCredits());

        return toResponse(courseRepository.save(course));
    }

    @Transactional
    public void deleteCourse(Long id) {

        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Course not found"));

        // Delete all enrollments belonging to this course first
        enrollmentRepository.deleteByCourseId(id);

        // Then its offerings
        offeringRepository.deleteByCourseId(id);

        // Then delete the course
        courseRepository.delete(course);
    }

    private void validate(CourseRequest request) {

        if (request.getDepartmentId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Department is required");
        }

        if (request.getCode() == null || request.getCode().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Course code is required");
        }

        if (request.getName() == null || request.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Course name is required");
        }

        if (request.getCredits() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Credits are required");
        }

        if (request.getCredits() < 1 || request.getCredits() > 10) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Credits must be between 1 and 10");
        }
    }

    private CourseResponse toResponse(Course course) {

        CourseResponse response = new CourseResponse();

        response.setId(course.getId());
        response.setDepartmentId(course.getDepartment().getId());
        response.setCode(course.getCode());
        response.setName(course.getName());
        response.setDescription(course.getDescription());
        response.setCredits(course.getCredits());
        response.setCreatedAt(course.getCreatedAt());

        return response;
    }

    
}