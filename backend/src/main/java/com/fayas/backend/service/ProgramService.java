package com.fayas.backend.service;

import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.repository.StudentProgramRepository;
import com.fayas.backend.validation.Titles;
import com.fayas.backend.dto.request.ProgramRequests.AddCourseRequest;
import com.fayas.backend.dto.request.ProgramRequests.ProgramRequest;
import com.fayas.backend.dto.request.ProgramRequests.UpdateCourseRequest;
import com.fayas.backend.dto.response.ProgramResponses.ProgramCourseResponse;
import com.fayas.backend.dto.response.ProgramResponses.ProgramResponse;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.Department;
import com.fayas.backend.entity.Program;
import com.fayas.backend.entity.ProgramCourse;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.CourseRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.ProgramCourseRepository;
import com.fayas.backend.repository.ProgramRepository;

@Service
public class ProgramService {

    private final ProgramRepository programRepository;
    private final ProgramCourseRepository programCourseRepository;
    private final BatchRepository batchRepository;
    private final DepartmentRepository departmentRepository;
    private final CourseRepository courseRepository;
    private final StudentProgramRepository studentProgramRepository;

    public ProgramService(
            ProgramRepository programRepository,
            ProgramCourseRepository programCourseRepository,
            BatchRepository batchRepository,
            DepartmentRepository departmentRepository,
            CourseRepository courseRepository,
            StudentProgramRepository studentProgramRepository) {

        this.programRepository = programRepository;
        this.programCourseRepository = programCourseRepository;
        this.batchRepository = batchRepository;
        this.departmentRepository = departmentRepository;
        this.courseRepository = courseRepository;
        this.studentProgramRepository = studentProgramRepository;
    }

    // ===================== PROGRAMS =====================

    public List<ProgramResponse> getPrograms() {
        return programRepository.findAll().stream()
                .sorted(Comparator.comparing(Program::getCode))
                .map(this::toResponse)
                .toList();
    }

    public ProgramResponse getProgram(Long id) {
        return toResponse(findProgram(id));
    }

    public ProgramResponse create(ProgramRequest request) {
        Program program = new Program();
        apply(program, request);
        return toResponse(programRepository.save(program));
    }

    public ProgramResponse update(Long id, ProgramRequest request) {
        Program program = findProgram(id);
        apply(program, request);
        return toResponse(programRepository.save(program));
    }

    // The curriculum is deleted with the program.
    public void delete(Long id) {

        Program program = findProgram(id);

        if (batchRepository.existsByProgramId(id)) {
            throw conflict("This program has batches, so it cannot be deleted. "
                    + "Archive it instead.");
        }

        if (studentProgramRepository.existsByProgramId(id)) {
            throw conflict("Students follow this program, so it cannot be deleted. "
                    + "Archive it instead.");
        }

        programRepository.delete(program);
    }

    private void apply(Program program, ProgramRequest request) {

        String code = request.code().trim().toUpperCase();

        programRepository.findByCode(code)
                .filter(other -> !other.getId().equals(program.getId()))
                .ifPresent(other -> {
                    throw conflict("A program with that code already exists");
                });

        Department department = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> badRequest("Department not found"));

        // Batches take their department from the program.
        if (program.getId() != null
                && !program.getDepartment().getId().equals(department.getId())
                && batchRepository.existsByProgramId(program.getId())) {
            throw conflict("This program has batches, so its department cannot change");
        }

        program.setDepartment(department);
        program.setCode(code);
        program.setName(request.name().trim());
        // A program from before the list of titles can keep its own title.
        String title = request.level().trim();

        if (!Titles.PROGRAM.contains(title) && !title.equals(program.getLevel())) {
            throw badRequest("Choose a title from the list");
        }

        program.setLevel(title);
        program.setDurationMonths(request.durationMonths());
        program.setDescription(blankToNull(request.description()));
        program.setStatus(request.status() == null ? "ACTIVE" : request.status());
    }

    // ===================== CURRICULUM =====================

    public List<ProgramCourseResponse> getCourses(Long programId) {

        findProgram(programId);

        return programCourseRepository
                .findByProgramIdOrderBySemesterAscCourseCodeAsc(programId).stream()
                .map(this::toResponse)
                .toList();
    }

    public ProgramCourseResponse addCourse(Long programId, AddCourseRequest request) {

        Program program = findProgram(programId);

        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> badRequest("Subject not found"));

        programCourseRepository.findByProgramIdAndCourseId(programId, course.getId())
                .ifPresent(other -> {
                    throw conflict(course.getCode() + " is already in this program, in semester "
                            + other.getSemester());
                });

        ProgramCourse item = new ProgramCourse();
        item.setProgram(program);
        item.setCourse(course);
        item.setSemester(request.semester());
        item.setCore(request.core() == null || request.core());

        return toResponse(programCourseRepository.save(item));
    }

    public ProgramCourseResponse updateCourse(
            Long programId, Long courseId, UpdateCourseRequest request) {

        ProgramCourse item = findItem(programId, courseId);
        item.setSemester(request.semester());
        if (request.core() != null) {
            item.setCore(request.core());
        }
        return toResponse(programCourseRepository.save(item));
    }

    public void removeCourse(Long programId, Long courseId) {
        programCourseRepository.delete(findItem(programId, courseId));
    }

    // ===================== HELPERS =====================

    private Program findProgram(Long id) {
        return programRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Program not found"));
    }

    private ProgramCourse findItem(Long programId, Long courseId) {
        return programCourseRepository.findByProgramIdAndCourseId(programId, courseId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "This subject is not in this program"));
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private ProgramResponse toResponse(Program p) {
        return new ProgramResponse(
                p.getId(), p.getDepartment().getId(), p.getDepartment().getName(),
                p.getCode(), p.getName(), p.getLevel(), p.getDurationMonths(),
                p.getDescription(), p.getStatus());
    }

    private ProgramCourseResponse toResponse(ProgramCourse item) {
        Course c = item.getCourse();
        return new ProgramCourseResponse(
                c.getId(), c.getCode(), c.getName(), c.getCredits(),
                item.getSemester(), item.isCore());
    }
}
