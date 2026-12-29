package com.fayas.backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Teacher;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.UserRepository;

/**
 * Who may touch the coursework of an offering:
 * - Admin: every offering.
 * - Teacher: only the offerings assigned to them now.
 * - Student: only the offerings they are enrolled in, and never a draft.
 */
@Component
public class CourseworkAccess {

    private final UserRepository userRepository;
    private final TeacherRepository teacherRepository;
    private final StudentRepository studentRepository;
    private final EnrollmentRepository enrollmentRepository;

    public CourseworkAccess(
            UserRepository userRepository,
            TeacherRepository teacherRepository,
            StudentRepository studentRepository,
            EnrollmentRepository enrollmentRepository) {

        this.userRepository = userRepository;
        this.teacherRepository = teacherRepository;
        this.studentRepository = studentRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    public User currentUser(Authentication authentication) {
        return SignedInUser.of(authentication, userRepository);
    }

    public Teacher teacherOf(User user) {
        return teacherRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Teacher profile not found"));
    }

    // The teacher profile to record as author, or null when an admin does it.
    public Teacher teacherOrNull(User user) {
        return "TEACHER".equals(user.getRole()) ? teacherOf(user) : null;
    }

    public Student studentOf(User user) {
        return studentRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Student profile not found"));
    }

    public void checkManages(CourseOffering offering, User user) {

        if ("ADMIN".equals(user.getRole())) {
            return;
        }

        if (!"TEACHER".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }

        if (offering.getTeacher() == null
                || !offering.getTeacher().getId().equals(teacherOf(user).getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You do not teach this subject offering");
        }
    }

    public void checkStudentCanSee(Assignment assignment, Student student) {

        if (!enrollmentRepository.existsByStudentIdAndOfferingId(
                student.getId(), assignment.getOffering().getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "You are not enrolled in this subject offering");
        }

        // Students must not learn that a draft exists.
        if ("DRAFT".equals(assignment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Assignment not found");
        }
    }
}
