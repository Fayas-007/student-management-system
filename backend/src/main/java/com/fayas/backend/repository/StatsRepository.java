package com.fayas.backend.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import com.fayas.backend.entity.User;

/** The numbers of the institute, counted in one query. */
public interface StatsRepository extends Repository<User, Long> {

    @PlainRead
    @Query(nativeQuery = true, value = """
            select
              (select count(*) from users) as "accounts",
              (select count(*) from users
                where not approved and email_verified) as "waitingAccounts",
              (select count(*) from users where role = 'STUDENT') as "students",
              (select count(*) from users
                where role = 'STUDENT' and approved) as "approvedStudents",
              (select count(*) from users where role = 'TEACHER') as "teachers",
              (select count(*) from users where role = 'ADMIN') as "admins",
              (select count(*) from students s left join users u on u.id = s.user_id
                where (u.id is null or u.approved) and not exists (
                  select 1 from student_programs sp
                  where sp.student_id = s.id and sp.batch_id is not null))
                as "studentsWithoutBatch",
              (select count(*) from students s left join users u on u.id = s.user_id
                where (u.id is null or u.approved) and not exists (
                  select 1 from student_programs sp
                  where sp.student_id = s.id and sp.program_id is not null))
                as "studentsWithoutProgram",
              (select count(*) from enrollments) as "enrollments",
              (select count(*) from departments) as "departments",
              (select count(*) from programs) as "programs",
              (select count(*) from courses) as "courses",
              (select count(*) from course_offerings
                where status = 'OPEN' and teacher_id is null) as "offeringsWithoutTeacher"
            """)
    Stats count();

    interface Stats {
        long getAccounts();
        long getWaitingAccounts();
        long getStudents();
        long getApprovedStudents();
        long getTeachers();
        long getAdmins();
        long getStudentsWithoutBatch();
        long getStudentsWithoutProgram();
        long getEnrollments();
        long getDepartments();
        long getPrograms();
        long getCourses();
        long getOfferingsWithoutTeacher();
    }
}
