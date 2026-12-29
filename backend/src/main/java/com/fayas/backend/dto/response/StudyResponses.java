package com.fayas.backend.dto.response;

public final class StudyResponses {

    private StudyResponses() {
    }

    // title is the level of the program, for example "HND". finished: the batch has graduated.
    public record StudentProgramResponse(
            Long programId, String programCode, String programName, String title,
            Long batchId, String batchName, boolean finished) {
    }

    public record PastStudyResponse(
            Long id, String title, String name, String institute, Integer finishedYear) {
    }
}
