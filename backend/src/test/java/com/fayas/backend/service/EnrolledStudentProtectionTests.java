package com.fayas.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.UserRequest;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.BatchRepository;
import com.fayas.backend.repository.DepartmentRepository;
import com.fayas.backend.repository.EnrollmentRepository;
import com.fayas.backend.repository.StudentRepository;
import com.fayas.backend.repository.TeacherRepository;
import com.fayas.backend.repository.UserRepository;

/** Runs without a database. */
class EnrolledStudentProtectionTests {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final StudentRepository studentRepository = mock(StudentRepository.class);
    private final EnrollmentRepository enrollmentRepository = mock(EnrollmentRepository.class);

    private final UserService userService = new UserService(
            userRepository,
            studentRepository,
            mock(PasswordEncoder.class),
            mock(JwtService.class),
            mock(TeacherRepository.class),
            enrollmentRepository,
            mock(DepartmentRepository.class),
            mock(StudentWorkGuard.class),
            mock(NotificationService.class),
            mock(EmailService.class),
            mock(StudyService.class));

    private final StudentService studentService = new StudentService(
            studentRepository,
            userRepository,
            enrollmentRepository,
            mock(BatchRepository.class),
            mock(StudentWorkGuard.class),
            mock(StudyService.class));

    private final User user = new User();

    @BeforeEach
    void enrolledStudent() {

        user.setId(1L);
        user.setEmail("student@test.local");
        user.setRole("STUDENT");

        Student student = new Student();
        student.setId(2L);
        student.setUser(user);

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(studentRepository.findByUserId(1L)).thenReturn(Optional.of(student));
        when(studentRepository.existsById(2L)).thenReturn(true);
        when(enrollmentRepository.existsByStudentId(2L)).thenReturn(true);
    }

    @Test
    void roleChangeIsRefusedBeforeAnythingIsSaved() {

        UserRequest request = new UserRequest();
        request.setEmail("student@test.local");
        request.setRole("TEACHER");

        assertRefused(() -> userService.updateUser(1L, request, null),
                "This student still has enrollments. Remove them first, then change the role.");

        assertThat(user.getRole()).isEqualTo("STUDENT");
        verify(userRepository, never()).save(any());
    }

    @Test
    void deletingTheAccountIsRefused() {

        assertRefused(() -> userService.deleteUser(1L),
                "This student still has enrollments. Remove them first, then delete the student.");

        verify(studentRepository, never()).delete(any());
        verify(userRepository, never()).delete(any());
    }

    @Test
    void deletingTheStudentIsRefused() {

        assertRefused(() -> studentService.deleteStudent(2L),
                "This student still has enrollments. Remove them first, then delete the student.");

        verify(studentRepository, never()).deleteById(any());
    }

    private void assertRefused(Runnable action, String reason) {

        ResponseStatusException e = catchThrowableOfType(
                ResponseStatusException.class, action::run);

        assertThat(e).isNotNull();
        assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(e.getReason()).isEqualTo(reason);
    }
}
