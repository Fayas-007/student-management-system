package com.fayas.backend.exception;

import java.util.Objects;
import tools.jackson.core.JacksonException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.validation.FieldError;
import java.sql.SQLException;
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
import org.springframework.web.multipart.MaxUploadSizeExceededException;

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
                .map(this::describe)
                .distinct()
                .collect(Collectors.joining(". "));

        return build(HttpStatus.BAD_REQUEST, message);
    }

    // Our own messages are full sentences ("Email is required"). The standard
    // ones ("must not be null") need the field name in front.
    private String describe(FieldError e) {

        if (e.isBindingFailure()) {
            return label(e.getField()) + " has the wrong format";
        }

        String message = String.valueOf(e.getDefaultMessage());

        return Character.isUpperCase(message.charAt(0))
                ? message
                : label(e.getField()) + " " + message;
    }

    // "details.maxMarks" -> "Max marks"
    private static String label(String field) {

        String words = field.substring(field.lastIndexOf('.') + 1)
                .replaceAll("([a-z])([A-Z])", "$1 $2")
                .toLowerCase()
                // The website calls a course a subject.
                .replace("course", "subject");

        return Character.toUpperCase(words.charAt(0)) + words.substring(1);
    }

    // A letter where a number belongs, e.g. /api/students/abc -> 400
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiError> handleTypeMismatch(
            MethodArgumentTypeMismatchException ex) {

        return build(HttpStatus.BAD_REQUEST, label(ex.getName()) + " has the wrong format");
    }

    // Broken or missing JSON body -> 400
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiError> handleUnreadable(
            HttpMessageNotReadableException ex) {

        // One value has the wrong type, such as 31 February: say which one.
        if (ex.getCause() instanceof JacksonException json) {

            String field = json.getPath().stream()
                    .map(JacksonException.Reference::getPropertyName)
                    .filter(Objects::nonNull)
                    .reduce((first, last) -> last)
                    .orElse(null);

            if (field != null) {
                return build(HttpStatus.BAD_REQUEST, label(field) + " has the wrong format");
            }
        }

        return build(HttpStatus.BAD_REQUEST, "The request could not be read");
    }

    // PostgreSQL error code for a foreign key violation
    private static final String FOREIGN_KEY_VIOLATION = "23503";
    // A character that PostgreSQL cannot store, such as an invisible zero byte
    private static final String BAD_CHARACTER = "22021";

    // Foreign key hit (e.g. deleting a department that has courses), or
    // unique constraint hit (e.g. two people register the same email at once)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> handleConflict(
            DataIntegrityViolationException ex) {

        log.warn("Data integrity violation", ex);

        if (ex.getMostSpecificCause() instanceof SQLException sql
                && FOREIGN_KEY_VIOLATION.equals(sql.getSQLState())) {

            return build(
                    HttpStatus.CONFLICT,
                    "This record is linked to other records. Remove those links first."
            );
        }

        if (ex.getMostSpecificCause() instanceof SQLException sql
                && BAD_CHARACTER.equals(sql.getSQLState())) {

            return build(
                    HttpStatus.BAD_REQUEST,
                    "The text has a character that cannot be saved. Type it again."
            );
        }

        return build(
                HttpStatus.CONFLICT,
                "That value already exists or is not allowed"
        );
    }

    // Upload over the limits in application.properties -> 413
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiError> handleTooLarge(
            MaxUploadSizeExceededException ex) {

        return build(
                HttpStatus.CONTENT_TOO_LARGE,
                "The upload is too large. One file can be at most 10 MB."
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

        // Anything else is a real bug: log it, hide the details from the client.
        log.error("Unhandled exception", ex);

        return build(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong. Please try again."
        );
    }
}