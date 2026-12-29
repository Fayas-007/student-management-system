package com.fayas.backend.dto.response;

/** For the home page and the menu of an administrator. */
public record StatsResponse(
        long accounts, long waitingAccounts, long students, long approvedStudents,
        long teachers, long admins, long studentsWithoutBatch, long studentsWithoutProgram,
        long enrollments, long departments, long programs, long courses,
        long offeringsWithoutTeacher) {
}
