package com.fayas.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class GoogleTokenVerifier {

    public record GoogleProfile(
            String subject,
            String email,
            String givenName,
            String familyName) {}

    private final RestClient restClient = RestClient.create();

    @Value("${app.google.client-id:}")
    private String clientId;

    public GoogleProfile verify(String idToken) {

        if (clientId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Google login is not configured");
        }

        Map<String, Object> claims;

        try {
            // Google checks the signature and expiry and rejects bad tokens.
            claims = restClient.get()
                    .uri("https://oauth2.googleapis.com/tokeninfo?id_token={token}", idToken)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            throw unauthorized();
        }

        if (claims == null) {
            throw unauthorized();
        }

        String aud = str(claims.get("aud"));
        String iss = str(claims.get("iss"));
        String email = str(claims.get("email"));
        String sub = str(claims.get("sub"));
        boolean emailVerified = "true".equalsIgnoreCase(str(claims.get("email_verified")));

        boolean issuerOk = "accounts.google.com".equals(iss)
                || "https://accounts.google.com".equals(iss);

        // The token must be issued for OUR client id, by Google, with a verified email.
        if (!clientId.equals(aud) || !issuerOk || !emailVerified
                || email == null || sub == null) {
            throw unauthorized();
        }

        return new GoogleProfile(
                sub,
                email.toLowerCase(),
                str(claims.get("given_name")),
                str(claims.get("family_name")));
    }

    private String str(Object value) {
        return value == null ? null : value.toString();
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED, "Google sign-in failed");
    }
}