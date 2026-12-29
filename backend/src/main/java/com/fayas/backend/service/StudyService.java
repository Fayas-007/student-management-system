package com.fayas.backend.service;

import java.time.Year;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.StudyRequests.PastStudyRequest;
import com.fayas.backend.dto.request.StudyRequests.ProgramChoice;
import com.fayas.backend.dto.response.StudyResponses.PastStudyResponse;
import com.fayas.backend.dto.response.StudyResponses.StudentProgramResponse;
import com.fayas.backend.entity.Batch;
import com.fayas.backend.entity.PastStudy;
import com.fayas.backend.entity.Program;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.StudentProgram;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.PastStudyRepository;
import com.fayas.backend.repository.ProgramRepository;
import com.fayas.backend.repository.StudentProgramRepository;
import com.fayas.backend.validation.Titles;

/**
 * What a student studies now, and has studied before. Everything that changes
 * student_programs is here, because students.batch_id has to follow it: it holds the
 * batch of the first program.
 */
@Service
public class StudyService {

    private static final int MOST_PROGRAMS = 2;

    private final StudentProgramRepository studentPrograms;
    private final PastStudyRepository pastStudies;
    private final ProgramRepository programs;
    private final BatchRepository batches;

    public StudyService(
            StudentProgramRepository studentPrograms,
            PastStudyRepository pastStudies,
            ProgramRepository programs,
            BatchRepository batches) {

        this.studentPrograms = studentPrograms;
        this.pastStudies = pastStudies;
        this.programs = programs;
        this.batches = batches;
    }

    // ===================== READ =====================

    // Student id -> programs, in one query for all of them.
    public Map<Long, List<StudentProgramResponse>> programsOf(Collection<Long> studentIds) {

        return studentIds.isEmpty() ? Map.of()
                : studentPrograms.findByStudentIdInOrderById(studentIds).stream()
                        .collect(Collectors.groupingBy(sp -> sp.getStudent().getId(),
                                Collectors.mapping(StudyService::toResponse, Collectors.toList())));
    }

    public List<PastStudyResponse> pastStudiesOf(Long studentId) {
        return pastStudies.findByStudentIdOrderById(studentId).stream()
                .map(p -> new PastStudyResponse(
                        p.getId(), p.getTitle(), p.getName(), p.getInstitute(), p.getFinishedYear()))
                .toList();
    }

    // ===================== CHANGE =====================
    // The callers have a transaction.

    // The programs that the student follows now. Finished ones stay as they are.
    public void setPrograms(Student student, List<ProgramChoice> choices) {

        List<StudentProgram> all = rowsOf(student);
        List<StudentProgram> finished = all.stream().filter(StudentProgram::isFinished).toList();

        if (choices.isEmpty() && finished.isEmpty()) {
            throw badRequest("Choose the program that the student follows");
        }
        if (choices.size() > MOST_PROGRAMS) {
            throw badRequest("A student can follow at most two programs at the same time");
        }

        Set<Long> wanted = new HashSet<>();
        for (ProgramChoice choice : choices) {
            if (!wanted.add(choice.programId())) {
                throw badRequest("Choose two different programs");
            }
        }

        List<StudentProgram> dropped = all.stream()
                .filter(sp -> !sp.isFinished() && sp.getProgram() != null
                        && !wanted.contains(sp.getProgram().getId()))
                .toList();
        studentPrograms.deleteAllInBatch(dropped);

        List<StudentProgram> kept = new ArrayList<>(all);
        kept.removeAll(dropped);

        for (ProgramChoice choice : choices) {

            StudentProgram row = find(kept, choice.programId());

            if (row != null && row.isFinished()) {
                throw conflict("The student has already finished " + row.getProgram().getName());
            }

            if (row == null) {
                Program program = programs.findById(choice.programId())
                        .orElseThrow(() -> badRequest("Program not found"));

                if ("ARCHIVED".equals(program.getStatus())) {
                    throw conflict("This program is archived. Choose an active program.");
                }
                row = newRow(student, program);
                kept.add(row);
            }

            row.setBatch(batchOf(row, choice.batchId()));
            studentPrograms.save(row);
        }

        followFirst(student, kept);
    }

    // A program that was chosen, with a batch of that program.
    private Batch batchOf(StudentProgram row, Long batchId) {

        if (batchId == null) {
            return null;
        }
        if (row.getBatch() != null && row.getBatch().getId().equals(batchId)) {
            return row.getBatch();
        }

        Batch batch = batches.findById(batchId).orElseThrow(() -> badRequest("Batch not found"));

        if (batch.getProgram() == null || !batch.getProgram().getId().equals(row.getProgram().getId())) {
            throw badRequest("Batch " + batch.getName() + " does not belong to " + row.getProgram().getName());
        }
        if ("GRADUATED".equals(batch.getStatus())) {
            throw conflict("Batch " + batch.getName() + " has graduated. Choose an active batch.");
        }
        return batch;
    }

    // Moves inside the program of the batch. A student of one other program changes to this one.
    public void moveToBatch(List<Student> students, Batch batch) {

        Map<Long, List<StudentProgram>> rows = studentPrograms
                .findByStudentIdInOrderById(students.stream().map(Student::getId).toList()).stream()
                .collect(Collectors.groupingBy(sp -> sp.getStudent().getId()));

        for (Student student : students) {
            moveToBatch(student, new ArrayList<>(rows.getOrDefault(student.getId(), List.of())), batch);
        }
    }

    private void moveToBatch(Student student, List<StudentProgram> all, Batch batch) {

        List<StudentProgram> now = all.stream().filter(sp -> !sp.isFinished()).toList();

        StudentProgram row = batch.getProgram() == null ? null : find(all, batch.getProgram().getId());

        if (row == null && now.size() >= MOST_PROGRAMS
                && now.stream().noneMatch(sp -> isIn(sp, batch))) {
            throw conflict(student.getFirstName() + " " + student.getLastName()
                    + " follows two other programs. Change them on the Users page first.");
        }

        if (row == null) {
            row = now.stream().filter(sp -> isIn(sp, batch)).findFirst()
                    .orElseGet(() -> now.isEmpty() ? null : now.get(0));
        }
        if (row == null) {
            row = newRow(student, batch.getProgram());
            all.add(row);
        }

        row.setProgram(batch.getProgram());
        row.setBatch(batch);
        studentPrograms.save(row);
        followFirst(student, all);
    }

    // The student stays in the program. False: was not in this batch.
    public boolean leaveBatch(Student student, Long batchId) {

        List<StudentProgram> all = new ArrayList<>(rowsOf(student));
        List<StudentProgram> left = all.stream()
                .filter(sp -> sp.getBatch() != null && sp.getBatch().getId().equals(batchId))
                .toList();

        for (StudentProgram row : left) {
            if (row.getProgram() == null) {
                studentPrograms.delete(row);
                all.remove(row);
            } else {
                row.setBatch(null);
                studentPrograms.save(row);
            }
        }

        followFirst(student, all);
        return !left.isEmpty();
    }

    // Replaces the whole list.
    public void setPastStudies(Student student, List<PastStudyRequest> list) {

        for (PastStudyRequest r : list) {
            if (!Titles.isPastStudy(r.title())) {
                throw badRequest("Choose a title from the list");
            }
            if (r.finishedYear() != null && r.finishedYear() > Year.now().getValue()) {
                throw badRequest("A past study cannot end in the future");
            }
        }

        pastStudies.deleteAllInBatch(pastStudies.findByStudentIdOrderById(student.getId()));

        pastStudies.saveAll(list.stream().map(r -> {
            PastStudy p = new PastStudy();
            p.setStudent(student);
            p.setTitle(r.title());
            p.setName(r.name().trim());
            p.setInstitute(r.institute() == null || r.institute().isBlank() ? null : r.institute().trim());
            p.setFinishedYear(r.finishedYear());
            return p;
        }).toList());
    }

    // ===================== HELPERS =====================

    private List<StudentProgram> rowsOf(Student student) {
        return studentPrograms.findByStudentIdInOrderById(List.of(student.getId()));
    }

    private static StudentProgram newRow(Student student, Program program) {
        StudentProgram row = new StudentProgram();
        row.setStudent(student);
        row.setProgram(program);
        return row;
    }

    private static StudentProgram find(List<StudentProgram> rows, Long programId) {
        return rows.stream()
                .filter(sp -> sp.getProgram() != null && sp.getProgram().getId().equals(programId))
                .findFirst().orElse(null);
    }

    private static boolean isIn(StudentProgram row, Batch batch) {
        return row.getBatch() != null && row.getBatch().getId().equals(batch.getId());
    }

    // students.batch_id: the batch of the first program that still runs.
    private static void followFirst(Student student, List<StudentProgram> rows) {
        student.setBatch(rows.stream().filter(sp -> !sp.isFinished()).map(StudentProgram::getBatch)
                .filter(Objects::nonNull).findFirst()
                .orElseGet(() -> rows.stream().map(StudentProgram::getBatch)
                        .filter(Objects::nonNull).findFirst().orElse(null)));
    }

    private static StudentProgramResponse toResponse(StudentProgram sp) {
        Program p = sp.getProgram();
        Batch b = sp.getBatch();

        return new StudentProgramResponse(
                p == null ? null : p.getId(),
                p == null ? null : p.getCode(),
                p == null ? null : p.getName(),
                p == null ? null : p.getLevel(),
                b == null ? null : b.getId(),
                b == null ? null : b.getName(),
                sp.isFinished());
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
