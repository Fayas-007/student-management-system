package com.fayas.backend.service;


import java.util.List;

import org.springframework.http.HttpStatus;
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
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.Term;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.TermRepository;

@Service
public class StructureService {

    private final TeacherRepository teacherRepository;
    private final BatchRepository batchRepository;
    private final TermRepository termRepository;
    private final DepartmentRepository departmentRepository;
    private final StudentRepository studentRepository;

    public StructureService(
            TeacherRepository teacherRepository,
            BatchRepository batchRepository,
            TermRepository termRepository,
            DepartmentRepository departmentRepository,
            StudentRepository studentRepository) {

        this.teacherRepository = teacherRepository;
        this.batchRepository = batchRepository;
        this.termRepository = termRepository;
        this.departmentRepository = departmentRepository;
        this.studentRepository = studentRepository;
    }

    // ===================== TEACHERS =====================

    public List<TeacherResponse> getTeachers() {
        return teacherRepository.findAll().stream()
                .sorted((a, b) -> a.getFirstName().compareToIgnoreCase(b.getFirstName()))
                .map(this::toResponse)
                .toList();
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

    public List<BatchResponse> getBatches() {
        return batchRepository.findAll().stream()
                .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
                .map(this::toResponse)
                .toList();
    }

    public BatchResponse createBatch(BatchRequest r) {
        Batch b = new Batch();
        applyBatch(b, r);
        return toResponse(batchRepository.save(b));
    }

    public BatchResponse updateBatch(Long id, BatchRequest r) {
        Batch b = batchRepository.findById(id)
                .orElseThrow(() -> notFound("Batch not found"));
        applyBatch(b, r);
        return toResponse(batchRepository.save(b));
    }

    public void deleteBatch(Long id) {
        if (!batchRepository.existsById(id)) {
            throw notFound("Batch not found");
        }
        batchRepository.deleteById(id);
    }

    private void applyBatch(Batch b, BatchRequest r) {

        String name = r.name().trim();

        batchRepository.findByDepartmentIdAndNameIgnoreCase(r.departmentId(), name)
                .filter(other -> !other.getId().equals(b.getId()))
                .ifPresent(other -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "This department already has a batch with that name");
                });

        b.setDepartment(findDepartment(r.departmentId()));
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
        Term t = termRepository.findById(id)
                .orElseThrow(() -> notFound("Term not found"));

        termRepository.clearCurrent();
        t.setCurrent(true);

        return toResponse(termRepository.save(t));
    }

    private void applyTerm(Term t, TermRequest r) {

        if (!r.endDate().isAfter(r.startDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "End date must be after the start date");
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

    private BatchResponse toResponse(Batch b) {
        return new BatchResponse(
                b.getId(), b.getDepartment().getId(), b.getDepartment().getName(),
                b.getName(), b.getStartDate(), b.getStatus(),
                studentRepository.countByBatchId(b.getId()));
    }

    private TermResponse toResponse(Term t) {
        return new TermResponse(
                t.getId(), t.getName(), t.getStartDate(), t.getEndDate(), t.isCurrent());
    }
}