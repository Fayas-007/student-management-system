package com.fayas.backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.repository.AssessmentMarkRepository;
import com.fayas.backend.repository.SubmissionRepository;

/**
 * Stops deletes that would also delete students' work. The database removes
 * submissions and exam marks together with their student or offering, and a
 * student can have work in an offering they are no longer enrolled in.
 */
@Component
public class StudentWorkGuard {

    private final SubmissionRepository submissionRepository;
    private final AssessmentMarkRepository markRepository;

    public StudentWorkGuard(
            SubmissionRepository submissionRepository,
            AssessmentMarkRepository markRepository) {

        this.submissionRepository = submissionRepository;
        this.markRepository = markRepository;
    }

    // action: what the admin wanted to do, e.g. "delete the student"
    public void requireNoWorkOfStudent(Long studentId, String action) {

        if (submissionRepository.existsByStudentId(studentId)
                || markRepository.existsByStudentId(studentId)) {

            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This student has submitted work or exam marks, so you cannot " + action + ".");
        }
    }

    public void requireNoWorkInOffering(Long offeringId) {

        if (submissionRepository.existsByAssignmentOfferingId(offeringId)
                || markRepository.existsByAssessmentOfferingId(offeringId)) {

            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This offering has submitted work or exam marks, so it cannot be deleted. Close it instead.");
        }
    }
}
