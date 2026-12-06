package com.fayas.backend.service;

import com.fayas.backend.entity.User;
import com.fayas.backend.entity.VerificationCode;
import com.fayas.backend.repository.VerificationCodeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.HexFormat;

@Service
public class VerificationService {

    public static final String VERIFY_EMAIL = "VERIFY_EMAIL";
    public static final String RESET_PASSWORD = "RESET_PASSWORD";

    private static final int EXPIRY_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;
    private static final int RESEND_SECONDS = 60;

    private final VerificationCodeRepository repository;
    private final EmailService emailService;
    private final SecureRandom random = new SecureRandom();

    public VerificationService(
            VerificationCodeRepository repository,
            EmailService emailService) {
        this.repository = repository;
        this.emailService = emailService;
    }

    public void send(User user, String purpose) {

        repository.findFirstByUserIdAndPurposeOrderByCreatedAtDesc(user.getId(), purpose)
                .ifPresent(last -> {
                    if (last.getCreatedAt().plusSeconds(RESEND_SECONDS)
                            .isAfter(OffsetDateTime.now())) {
                        throw new ResponseStatusException(
                                HttpStatus.TOO_MANY_REQUESTS,
                                "Please wait a minute before requesting another code");
                    }
                });

        String code = String.format("%06d", random.nextInt(1_000_000));

        VerificationCode entity = new VerificationCode();
        entity.setUserId(user.getId());
        entity.setPurpose(purpose);
        entity.setCodeHash(hash(user.getId(), purpose, code));
        entity.setExpiresAt(OffsetDateTime.now().plusMinutes(EXPIRY_MINUTES));
        repository.save(entity);

        emailService.sendCode(user.getEmail(), purpose, code);
    }

    // noRollbackFor so the failed-attempt counter is saved.
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public void verify(User user, String purpose, String code) {

        VerificationCode latest = repository
                .findFirstByUserIdAndPurposeOrderByCreatedAtDesc(user.getId(), purpose)
                .orElseThrow(this::invalid);

        if (latest.isUsed() || latest.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw invalid();
        }

        if (latest.getAttempts() >= MAX_ATTEMPTS) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Too many attempts. Request a new code.");
        }

        boolean matches = MessageDigest.isEqual(
                latest.getCodeHash().getBytes(StandardCharsets.UTF_8),
                hash(user.getId(), purpose, code).getBytes(StandardCharsets.UTF_8));

        if (!matches) {
            latest.setAttempts(latest.getAttempts() + 1);
            repository.save(latest);
            throw invalid();
        }

        latest.setUsed(true);
        repository.save(latest);
    }

    private ResponseStatusException invalid() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid or expired code");
    }

    private String hash(Long userId, String purpose, String code) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            String input = userId + ":" + purpose + ":" + code;
            return HexFormat.of().formatHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}