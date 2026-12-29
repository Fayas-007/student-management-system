package com.fayas.backend.service;

import org.springframework.data.domain.Page;
import com.fayas.backend.repository.StudentProgramRepository;
import com.fayas.backend.repository.IdCount;

import java.util.Map;
import com.fayas.backend.dto.response.PageResponse;
import com.fayas.backend.dto.request.PageParams;
import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.StructureRequests.BatchRequest;
import com.fayas.backend.dto.request.StructureRequests.TeacherUpdate;
import com.fayas.backend.dto.request.StructureRequests.TermRequest;
import com.fayas.backend.dto.response.StructureResponses.BatchResponse;
import com.fayas.backend.dto.response.StructureResponses.TeacherResponse;
import com.fayas.backend.dto.response.StructureResponses.TermResponse;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.Department;
import com.fayas.backend.entity.Program;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.ProgramRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;
import com.fayas.backend.repository.UserRepository;

@Service
public class StructureService {

    private final TeacherRepository teacherRepository;
    private final BatchRepository batchRepository;
    private final TermRepository termRepository;
    private final DepartmentRepository departmentRepository;
    private final StudentRepository studentRepository;
    private final ProgramRepository programRepository;
    private final UserRepository userRepository;
    private final StudentProgramRepository studentProgramRepository;

    public StructureService(
            TeacherRepository teacherRepository,
            BatchRepository batchRepository,
            TermRepository termRepository,
            DepartmentRepository departmentRepository,
            StudentRepository studentRepository,
            ProgramRepository programRepository,
            UserRepository userRepository,
            StudentProgramRepository studentProgramRepository) {

        this.teacherRepository = teacherRepository;
        this.batchRepository = batchRepository;
        this.termRepository = termRepository;
        this.departmentRepository = departmentRepository;
        this.studentRepository = studentRepository;
        this.programRepository = programRepository;
        this.userRepository = userRepository;
        this.studentProgramRepository = studentProgramRepository;
    }

    // ===================== TEACHERS =====================

    public List<TeacherResponse> getTeachers() {
        return teacherRepository.findAll().stream()
                .sorted((a, b) -> a.getFirstName().compareToIgnoreCase(b.getFirstName()))
                .map(this::toResponse)
                .toList();
    }

    // The logged-in teacher's own profile.
    public TeacherResponse getMyTeacherProfile(Authentication authentication) {

        User user = SignedInUser.of(authentication, userRepository);

        return teacherRepository.findByUserId(user.getId())
                .map(this::toResponse)
                .orElseThrow(() -> notFound("Teacher profile not found"));
    }

    public TeacherResponse updateTeacher(Long id, TeacherUpdate r) {

        Teacher t = teacherRepository.findById(id)
                .orElseThrow(() -> notFound("Teacher not found"));

        t.setFirstName(r.firstName().trim());
        t.setLastName(r.lastName() == null ? "" : r.lastName().trim());
        t.setPhone(blankToNull(r.phone()));
        t.setJobTitle(blankToNull(r.jobTitle()));
        t.setDepartment(r.departmentId() == null ? null : findDepartment(r.departmentId()));

        return toResponse(teacherRepository.save(t));
    }

    // ===================== BATCHES =====================

    // programId is optional: empty means every batch.
    public List<BatchResponse> getBatches(Long programId) {

        List<Batch> batches = programId == null
                ? batchRepository.findAll()
                : batchRepository.findByProgramId(programId);

        Map<Long, Long> students = studentsIn(batches);

        return batches.stream()
                .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
                .map(b -> toResponse(b, students))
                .toList();
    }

    private static final Map<String, List<String>> BATCH_SORT_COLUMNS = Map.of(
            "name", List.of("b.name"),
            "program", List.of("p.code", "b.name"),
            "startDate", List.of("b.startDate"),
            "status", List.of("b.status", "b.name"));

    public PageResponse<BatchResponse> getBatches(PageParams params, Long programId, String status) {
        Page<Batch> page = batchRepository.search(params.pattern(), programId, status,
                params.toPageable(BATCH_SORT_COLUMNS, "name", "b.id"));
        Map<Long, Long> students = studentsIn(page.getContent());

        return PageResponse.of(page, b -> toResponse(b, students));
    }

    public BatchResponse createBatch(BatchRequest r) {
        Batch b = new Batch();
        applyBatch(b, r);
        return toResponse(batchRepository.save(b));
    }

    // The students of the batch follow its program.
    @Transactional
    public BatchResponse updateBatch(Long id, BatchRequest r) {
        Batch b = batchRepository.findById(id)
                .orElseThrow(() -> notFound("Batch not found"));
        Long before = b.getProgram() == null ? null : b.getProgram().getId();
        applyBatch(b, r);
        BatchResponse response = toResponse(batchRepository.save(b));

        if (!b.getProgram().getId().equals(before)) {

            if (studentProgramRepository.countAlreadyIn(id, b.getProgram().getId()) > 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "A student of this batch already follows that program too, so the batch cannot change to it.");
            }
            studentProgramRepository.changeProgramOfBatch(id, b.getProgram());
        }
        return response;
    }

    @Transactional
    public void deleteBatch(Long id) {
        if (!batchRepository.existsById(id)) {
            throw notFound("Batch not found");
        }
        studentProgramRepository.deleteWithoutProgram(id);
        batchRepository.deleteById(id);
    }

    private void applyBatch(Batch b, BatchRequest r) {

        Program program = programRepository.findById(r.programId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Program not found"));

        boolean sameProgram = b.getProgram() != null
                && b.getProgram().getId().equals(program.getId());

        if ("ARCHIVED".equals(program.getStatus()) && !sameProgram) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This program is archived. Choose an active program.");
        }

        // The department always comes from the program.
        Department department = program.getDepartment();
        String name = r.name().trim();

        batchRepository.findByDepartmentIdAndNameIgnoreCase(department.getId(), name)
                .filter(other -> !other.getId().equals(b.getId()))
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "This department already has a batch with that name");
                });

        b.setProgram(program);
        b.setDepartment(department);
        b.setName(name);
        b.setStartDate(r.startDate());
        b.setStatus(r.status() == null ? "ACTIVE" : r.status());
    }

    // ===================== TERMS =====================

    public List<TermResponse> getTerms() {
        return termRepository.findAll().stream()
                .sorted((a, b) -> b.getStartDate().compareTo(a.getStartDate()))
                .map(this::toResponse)
                .toList();
    }

    public TermResponse createTerm(TermRequest r) {
        Term t = new Term();
        applyTerm(t, r);
        return toResponse(termRepository.save(t));
    }

    public TermResponse updateTerm(Long id, TermRequest r) {
        Term t = termRepository.findById(id)
                .orElseThrow(() -> notFound("Term not found"));
        applyTerm(t, r);
        return toResponse(termRepository.save(t));
    }

    public void deleteTerm(Long id) {
        if (!termRepository.existsById(id)) {
            throw notFound("Term not found");
        }
        termRepository.deleteById(id);
    }

    @Transactional
    public TermResponse makeCurrent(Long id) {

        // Clear first, then load. A term loaded before the bulk update would
        // still look current, and Hibernate would not save the change.
        termRepository.clearCurrent();

        Term t = termRepository.findById(id)
                .orElseThrow(() -> notFound("Term not found"));
        t.setCurrent(true);

        return toResponse(termRepository.save(t));
    }

    private void applyTerm(Term t, TermRequest r) {

        if (!r.endDate().isAfter(r.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "End date must be after the start date");
        }

        // Longer is almost always a wrong year.
        if (r.endDate().isAfter(r.startDate().plusYears(1))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "A term can be at most one year long. Check the years.");
        }

        String name = r.name().trim();

        termRepository.findByNameIgnoreCase(name)
                .filter(other -> !other.getId().equals(t.getId()))
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "A term with that name already exists");
                });

        t.setName(name);
        t.setStartDate(r.startDate());
        t.setEndDate(r.endDate());
    }

    // ===================== HELPERS =====================

    private Department findDepartment(Long id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Department not found"));
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private TeacherResponse toResponse(Teacher t) {
        Department d = t.getDepartment();
        return new TeacherResponse(
                t.getId(), t.getUser().getId(), t.getFirstName(), t.getLastName(),
                t.getEmail(), t.getPhone(),
                d == null ? null : d.getId(),
                d == null ? null : d.getName(),
                t.getJobTitle());
    }

    // Batch id -> number of students.
    private Map<Long, Long> studentsIn(List<Batch> batches) {
        return batches.isEmpty() ? Map.of()
                : IdCount.toMap(studentRepository.countByBatches(
                        batches.stream().map(Batch::getId).toList()));
    }

    private BatchResponse toResponse(Batch b) {
        return toResponse(b, studentsIn(List.of(b)));
    }

    private BatchResponse toResponse(Batch b, Map<Long, Long> students) {

        Program p = b.getProgram();

        LocalDate expectedEndDate = p == null || b.getStartDate() == null
                ? null
                : b.getStartDate().plusMonths(p.getDurationMonths());

        return new BatchResponse(
                b.getId(), b.getDepartment().getId(), b.getDepartment().getName(),
                b.getName(), b.getStartDate(), b.getStatus(),
                students.getOrDefault(b.getId(), 0L),
                p == null ? null : p.getId(),
                p == null ? null : p.getCode(),
                p == null ? null : p.getName(),
                expectedEndDate);
    }

    private TermResponse toResponse(Term t) {
        return new TermResponse(
                t.getId(), t.getName(), t.getStartDate(), t.getEndDate(), t.isCurrent());
    }
}