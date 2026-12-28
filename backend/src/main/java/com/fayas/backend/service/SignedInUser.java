package com.fayas.backend.service;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.server.ResponseStatusException;

import com.fayas.backend.entity.User;
import com.fayas.backend.repository.UserRepository;

/** The account behind a request. */
public final class SignedInUser {

    private SignedInUser() {
    }

    // JwtAuthenticationFilter has read the account from the database for this request
    // already, so it is not asked a second time.
    public static User of(Authentication authentication, UserRepository users) {

        if (authentication.getDetails() instanceof User user) {
            return user;
        }

        return users.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));
    }
}
