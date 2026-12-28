package com.fayas.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.fayas.backend.entity.FinalResult;

/**
 * The GPA: grade points weighted by credits.
 *
 * A course that was taken more than once counts once, with the best attempt.
 * To use another retake rule, change only BEST_FIRST.
 */
record Gpa(BigDecimal value, int credits, Collection<FinalResult> counted) {

    // With equal points and percent, the newer attempt counts.
    private static final Comparator<FinalResult> BEST_FIRST = Comparator
            .comparing(FinalResult::getGradePoints)
            .thenComparing(FinalResult::getTotalPercent)
            .thenComparing(FinalResult::getId)
            .reversed();

    static Gpa of(List<FinalResult> results) {

        Map<Long, FinalResult> bestByCourse = new HashMap<>();

        results.stream().sorted(BEST_FIRST).forEach(r -> bestByCourse.putIfAbsent(
                r.getEnrollment().getOffering().getCourse().getId(), r));

        int credits = 0;
        BigDecimal points = BigDecimal.ZERO;

        for (FinalResult r : bestByCourse.values()) {
            credits += r.getCredits();
            points = points.add(r.getGradePoints().multiply(BigDecimal.valueOf(r.getCredits())));
        }

        BigDecimal value = credits == 0 ? null
                : points.divide(BigDecimal.valueOf(credits), 2, RoundingMode.HALF_UP);

        return new Gpa(value, credits, bestByCourse.values());
    }
}
