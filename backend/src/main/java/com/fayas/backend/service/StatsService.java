package com.fayas.backend.service;

import org.springframework.stereotype.Service;

import com.fayas.backend.dto.response.StatsResponse;
import com.fayas.backend.repository.StatsRepository;
import com.fayas.backend.repository.StatsRepository.Stats;

@Service
public class StatsService {

    private final StatsRepository statsRepository;

    public StatsService(StatsRepository statsRepository) {
        this.statsRepository = statsRepository;
    }

    public StatsResponse getStats() {

        Stats s = statsRepository.count();

        return new StatsResponse(
                s.getAccounts(), s.getWaitingAccounts(),
                s.getStudents(), s.getApprovedStudents(),
                s.getTeachers(), s.getAdmins(), s.getStudentsWithoutBatch(), s.getStudentsWithoutProgram(),
                s.getEnrollments(), s.getDepartments(), s.getPrograms(), s.getCourses(),
                s.getOfferingsWithoutTeacher());
    }
}
