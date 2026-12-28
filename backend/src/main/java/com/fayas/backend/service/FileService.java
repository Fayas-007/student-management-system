package com.fayas.backend.service;

import java.util.Optional;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.entity.Assignment;
import com.fayas.backend.entity.StoredFile;
import com.fayas.backend.entity.Submission;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.AssignmentRepository;
import com.fayas.backend.repository.StoredFileRepository;
import com.fayas.backend.repository.SubmissionRepository;

/** Downloads. A file can be seen by the people who can see what it is attached to. */
@Service
public class FileService {

    private final StoredFileRepository fileRepository;
    private final AssignmentRepository assignmentRepository;
    private final SubmissionRepository submissionRepository;
    private final FileStorageService storage;
    private final CourseworkAccess access;

    public FileService(
            StoredFileRepository fileRepository,
            AssignmentRepository assignmentRepository,
            SubmissionRepository submissionRepository,
            FileStorageService storage,
            CourseworkAccess access) {

        this.fileRepository = fileRepository;
        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.storage = storage;
        this.access = access;
    }

    public record Download(String name, String contentType, Resource content) {
    }

    @Transactional(readOnly = true)
    public Download download(Long id, Authentication authentication) {

        User user = access.currentUser(authentication);

        StoredFile file = fileRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "File not found"));

        checkCanDownload(file, user);

        return new Download(file.getOriginalName(), file.getContentType(), storage.open(file));
    }

    private void checkCanDownload(StoredFile file, User user) {

        boolean isStudent = "STUDENT".equals(user.getRole());

        Optional<Submission> submission = submissionRepository.findByFilesId(file.getId());

        if (submission.isPresent()) {

            if (!isStudent) {
                access.checkManages(submission.get().getAssignment().getOffering(), user);
            } else if (!submission.get().getStudent().getId()
                    .equals(access.studentOf(user).getId())) {
                throw denied();
            }

            return;
        }

        // Attached to nothing: nobody may have it.
        Assignment assignment = assignmentRepository.findByFilesId(file.getId())
                .orElseThrow(this::denied);

        if (isStudent) {
            access.checkStudentCanSee(assignment, access.studentOf(user));
        } else {
            access.checkManages(assignment.getOffering(), user);
        }
    }

    private ResponseStatusException denied() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
    }
}
