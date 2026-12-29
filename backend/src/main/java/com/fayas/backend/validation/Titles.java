package com.fayas.backend.validation;

import java.util.List;

/**
 * The titles that a program or a past study can have, from low to high. They follow the
 * levels of the Sri Lanka Qualifications Framework (SLQF), with the common names of other
 * qualifications. The website has the same list in frontend/lib/titles.ts, so change both.
 */
public final class Titles {

    private Titles() {
    }

    public static final List<String> SCHOOL = List.of("GCE O/L", "GCE A/L");

    public static final List<String> PROGRAM = List.of(
            "Certificate",
            "Advanced Certificate",
            "NVQ Certificate",
            "Foundation",
            "Diploma",
            "National Diploma",
            "Higher Diploma",
            "HND",
            "Bachelor's Degree",
            "Bachelor's Honours Degree",
            "Postgraduate Certificate",
            "Postgraduate Diploma",
            "Master's Degree",
            "MPhil",
            "Doctorate",
            "Professional Qualification",
            "Other");

    // A school exam can be a past study, but not a program.
    public static boolean isPastStudy(String title) {
        return PROGRAM.contains(title) || SCHOOL.contains(title);
    }
}
