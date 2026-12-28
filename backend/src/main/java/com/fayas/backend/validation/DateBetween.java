package com.fayas.backend.validation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.time.LocalDate;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/** Catches a mistyped year, such as 0206 or 20266. No date is fine. */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.TYPE_USE})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = DateBetween.Validator.class)
public @interface DateBetween {

    String message() default "Check the year of the date";

    String min() default "2000-01-01";

    String max() default "2100-12-31";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<DateBetween, LocalDate> {

        private LocalDate min;
        private LocalDate max;

        @Override
        public void initialize(DateBetween rule) {
            min = LocalDate.parse(rule.min());
            max = LocalDate.parse(rule.max());
        }

        @Override
        public boolean isValid(LocalDate day, ConstraintValidatorContext context) {
            return day == null || !day.isBefore(min) && !day.isAfter(max);
        }
    }
}
