package com.fayas.backend.service;

import com.fayas.backend.entity.RefreshToken;
import com.fayas.backend.repository.RefreshTokenRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshTokenService {

    private static final long EXPIRY_DAYS = 14;

    private final RefreshTokenRepository repository;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository repository) {
        this.repository = repository;
    }

    // Creates a new refresh token, stores only its hash, returns the raw value.
    public String issue(Long userId) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        RefreshToken token = new RefreshToken();
        token.setUserId(userId);
        token.setTokenHash(hash(raw));
        token.setExpiresAt(OffsetDateTime.now().plusDays(EXPIRY_DAYS));
        repository.save(token);

        return raw;
    }

    // Validates and revokes the token (rotation). Returns the user id.
    // noRollbackFor so the "revoke everything" on reuse still gets committed.
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Long consume(String raw) {
        RefreshToken token = repository.findByTokenHash(hash(raw))
                .orElseThrow(this::unauthorized);

        if (token.isRevoked()) {
            // An already-used token came back: treat as theft, kill all sessions.
            repository.revokeAllForUser(token.getUserId());
            throw unauthorized();
        }

        if (token.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw unauthorized();
        }

        token.setRevoked(true);
        repository.save(token);
        return token.getUserId();
    }

    public void revoke(String raw) {
        repository.findByTokenHash(hash(raw)).ifPresent(t -> {
            t.setRevoked(true);
            repository.save(t);
        });
    }

    @Transactional
    public void revokeAll(Long userId) {
        repository.revokeAllForUser(userId);
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token");
    }

    private String hash(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}