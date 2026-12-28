package com.fayas.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * The person proved who they are, but an administrator has not approved the
 * account yet. The frontend knows this message and opens its waiting page.
 */
public class AccountNotApprovedException extends ResponseStatusException {

    public AccountNotApprovedException() {
        super(HttpStatus.FORBIDDEN, "ACCOUNT_NOT_APPROVED");
    }
}
