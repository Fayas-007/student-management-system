package com.fayas.backend.service;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.entity.StoredFile;
import com.fayas.backend.entity.User;
import com.fayas.backend.repository.StoredFileRepository;

/**
 * Keeps uploaded files in one folder on disk, under a random name.
 * It does not decide who may see a file: FileService does that.
 * To move to S3 later, replace the disk calls in this class.
 */
@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    private static final long MAX_BYTES = 10L * 1024 * 1024;

    // Allowed file endings. The type comes from here, never from the browser.
    private static final Map<String, String> TYPES = Map.ofEntries(
            Map.entry("pdf", "application/pdf"),
            Map.entry("doc", "application/msword"),
            Map.entry("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
            Map.entry("ppt", "application/vnd.ms-powerpoint"),
            Map.entry("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
            Map.entry("xls", "application/vnd.ms-excel"),
            Map.entry("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
            Map.entry("csv", "text/csv"),
            Map.entry("txt", "text/plain"),
            Map.entry("png", "image/png"),
            Map.entry("jpg", "image/jpeg"),
            Map.entry("jpeg", "image/jpeg"),
            Map.entry("zip", "application/zip"));

    private final StoredFileRepository repository;
    private final Path folder;

    public FileStorageService(
            StoredFileRepository repository,
            @Value("${app.storage.path}") String folder) {

        // An empty path would mean the project folder itself.
        if (folder.isBlank()) {
            throw new IllegalStateException("STORAGE_PATH is empty. Set a folder or remove the line.");
        }

        this.repository = repository;
        this.folder = Path.of(folder).toAbsolutePath().normalize();
    }

    // If the surrounding transaction fails, the file on disk is removed again.
    @Transactional(propagation = Propagation.MANDATORY)
    public StoredFile store(MultipartFile upload, User uploader) {

        String name = cleanName(upload.getOriginalFilename());
        String ending = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String type = name.contains(".") ? TYPES.get(ending) : null;

        if (type == null) {
            throw badRequest("This file type is not allowed: " + name
                    + ". Allowed: pdf, Word, PowerPoint, Excel, csv, txt, png, jpg, zip.");
        }

        if (upload.isEmpty()) {
            throw badRequest("This file is empty: " + name);
        }

        if (upload.getSize() > MAX_BYTES) {
            throw badRequest("This file is larger than 10 MB: " + name);
        }

        String key = UUID.randomUUID().toString();
        onRollback(key);

        try (InputStream in = upload.getInputStream()) {
            Files.createDirectories(folder);
            Files.copy(in, folder.resolve(key));
        } catch (IOException e) {
            throw new UncheckedIOException("Could not store the upload", e);
        }

        StoredFile file = new StoredFile();
        file.setUploadedBy(uploader);
        file.setOriginalName(name);
        file.setContentType(type);
        file.setSizeBytes(upload.getSize());
        file.setStorageKey(key);

        return repository.save(file);
    }

    // The bytes go only after the database change is final.
    @Transactional(propagation = Propagation.MANDATORY)
    public void delete(StoredFile file) {

        repository.delete(file);
        String key = file.getStorageKey();

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteFromDisk(key);
            }
        });
    }

    public Resource open(StoredFile file) {

        Path path = folder.resolve(file.getStorageKey());

        if (!Files.isRegularFile(path)) {
            log.error("Stored file {} is missing in {}", file.getId(), folder);
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "This file is no longer available");
        }

        return new FileSystemResource(path);
    }

    private void onRollback(String key) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    deleteFromDisk(key);
                }
            }
        });
    }

    private void deleteFromDisk(String key) {
        try {
            Files.deleteIfExists(folder.resolve(key));
        } catch (IOException e) {
            log.warn("Could not delete stored file {}", key, e);
        }
    }

    // Some browsers send a full path. Keep the name only, without control characters.
    private static String cleanName(String original) {

        String name = original == null ? "" : original;
        name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        name = name.replaceAll("\\p{Cntrl}", "").trim();

        // Keep the end, because the file ending is there.
        return name.length() > 255 ? name.substring(name.length() - 255) : name;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
