package com.fayas.backend.exception;

import java.time.OffsetDateTime;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * One place that turns exceptions into clean JSON errors.
 * The frontend (lib/api.ts) already reads the "message" field.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log =
            LoggerFactory.getLogger(GlobalExceptionHandler.class);

    public record ApiError(
            int status,
            String error,
            String message,
            OffsetDateTime timestamp) {
    }

    private ResponseEntity<ApiError> build(HttpStatus status, String message) {

        ApiError body = new ApiError(
                status.value(),
                status.getReasonPhrase(),
                message,
                OffsetDateTime.now()
        );

        return ResponseEntity.status(status).body(body);
    }

    // @Valid failures -> 400 with the field messages
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(
            MethodArgumentNotValidException ex) {

        String message = ex.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(e -> e.getField() + ": " + e.getDefaultMessage())
                .collect(Collectors.joining(", "));

        return build(HttpStatus.BAD_REQUEST, message);
    }

    // Broken or missing JSON body -> 400
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> handleUnreadable(
            HttpMessageNotReadableException ex) {

        return build(HttpStatus.BAD_REQUEST, "Malformed request body");
    }

    // Unique constraint hit (e.g. two people register the same email at once)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> handleConflict(
            DataIntegrityViolationException ex) {

        log.warn("Data integrity violation", ex);

        return build(
                HttpStatus.CONFLICT,
                "That value already exists or is not allowed"
        );
    }

    // Spring Security access denied thrown inside a controller/service -> 403
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> handleAccessDenied(
            AccessDeniedException ex) {

        return build(HttpStatus.FORBIDDEN, "Access denied");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleAny(Exception ex) {

        // ResponseStatusException, 404 for unknown paths, 405, etc.
        if (ex instanceof ErrorResponse er) {

            HttpStatus status = HttpStatus.resolve(er.getStatusCode().value());

            if (status == null) {
                status = HttpStatus.INTERNAL_SERVER_ERROR;
            }

            String detail = er.getBody().getDetail();

            return build(
                    status,
                    detail != null ? detail : status.getReasonPhrase()
            );
        }

        // TRANSITIONAL: the old "throw new RuntimeException("...")" calls in
        // the services. Returns 400 with their message instead of a 500.
        // Remove this once every service uses ResponseStatusException.
        if (ex.getClass() == RuntimeException.class) {

            return build(
                    HttpStatus.BAD_REQUEST,
                    ex.getMessage() != null ? ex.getMessage() : "Bad request"
            );
        }

        // Anything else is a real bug: log it, hide the details from the client.
        log.error("Unhandled exception", ex);

        return build(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong. Please try again."
        );
    }
}
