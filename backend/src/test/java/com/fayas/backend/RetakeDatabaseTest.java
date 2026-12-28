package com.fayas.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.dto.request.EnrollmentRequest;
import com.fayas.backend.entity.Course;
import com.fayas.backend.entity.CourseOffering;
import com.fayas.backend.entity.Student;
import com.fayas.backend.entity.Term;
import com.fayas.backend.service.EnrollmentService;

import jakarta.persistence.EntityManager;

/**
 * Runs the real migrations and saves a retake in PostgreSQL.
 * It never uses the database in .env: it is skipped unless TEST_DB_URL,
 * TEST_DB_USERNAME and TEST_DB_PASSWORD point to an empty test database.
 */
@EnabledIfEnvironmentVariable(named = "TEST_DB_URL", matches = ".+")
@SpringBootTest(properties = {
        "spring.datasource.url=${TEST_DB_URL}",
        "spring.datasource.username=${TEST_DB_USERNAME}",
        "spring.datasource.password=${TEST_DB_PASSWORD}",
        "JWT_SECRET=only-for-tests-only-for-tests-only-for-tests"
})
@Transactional
class RetakeDatabaseTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private EnrollmentService service;

    @Test
    void savesARetakeInALaterTermButNotTwiceInOneTerm() {
        Student student = new Student();
        student.setFirstName("Test");
        student.setLastName("Student");
        student.setEmail("retake-test@example.com");
        entityManager.persist(student);

        Course course = new Course();
        course.setCode("RETAKE-TEST");
        course.setName("Retake test");
        course.setCredits(3);
        entityManager.persist(course);

        CourseOffering first = offering(course, term("Retake test 1", 2025));
        CourseOffering second = offering(course, term("Retake test 2", 2026));

        service.createEnrollment(request(student, first));
        service.createEnrollment(request(student, second));
        entityManager.flush();

        assertThat(entityManager.createQuery(
                "select count(e) from Enrollment e where e.student = :student", Long.class)
                .setParameter("student", student)
                .getSingleResult()).isEqualTo(2);

        assertThatThrownBy(() -> service.createEnrollment(request(student, second)))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("already enrolled");
    }

    private EnrollmentRequest request(Student student, CourseOffering offering) {
        EnrollmentRequest request = new EnrollmentRequest();
        request.setStudentId(student.getId());
        request.setOfferingId(offering.getId());
        return request;
    }

    private Term term(String name, int year) {
        Term term = new Term();
        term.setName(name);
        term.setStartDate(LocalDate.of(year, 1, 1));
        term.setEndDate(LocalDate.of(year, 6, 1));
        entityManager.persist(term);
        return term;
    }

    private CourseOffering offering(Course course, Term term) {
        CourseOffering offering = new CourseOffering();
        offering.setCourse(course);
        offering.setTerm(term);
        entityManager.persist(offering);
        return offering;
    }
}
