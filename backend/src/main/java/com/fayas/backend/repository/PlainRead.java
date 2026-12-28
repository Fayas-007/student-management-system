package com.fayas.backend.repository;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * For a query that only reads: without this, Spring Data opens a transaction for it, and
 * the COMMIT is one more round trip to the database. The database is far away (about
 * 0.1 seconds for each round trip). Inside a service transaction it changes nothing.
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Transactional(propagation = Propagation.SUPPORTS, readOnly = true)
public @interface PlainRead {
}
