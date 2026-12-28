package com.fayas.backend.validation;

/**
 * Patterns that more than one form uses. The website checks the same rules in
 * frontend/lib/validate.ts, so change both. Every pattern accepts an empty value:
 * whether a field may be empty is decided with @NotBlank.
 */
public final class Rules {

    private Rules() {
    }

    // Letters of any language, with spaces, dots, apostrophes and hyphens.
    // 200C and 200D join letters in Sinhala names.
    public static final String PERSON_NAME =
            "\\s*|(?=.*\\p{L})[\\p{L}\\p{M}\\u200C\\u200D .,'\\u2019()\\-]+";

    // 7 to 15 digits. Spaces, hyphens and brackets may be between them.
    public static final String PHONE =
            "\\s*|\\s*\\+?(?=(?:[ ()\\-]*[0-9]){7,15}[ ()\\-]*$)[0-9 ()\\-]+";

    // @Email alone accepts name@example without an ending.
    public static final String EMAIL =
            "\\s*|\\s*[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)+\\s*";

    // Short codes, such as CS101 or HND-IT.
    public static final String CODE =
            "\\s*|\\s*[\\p{L}\\p{N}][\\p{L}\\p{N} ._/\\-]*";

    // Titles and names of things: not only symbols.
    public static final String TITLE =
            "(?s)\\s*|.*[\\p{L}\\p{N}].*";

    public static final String PERSON_NAME_MESSAGE = " can only have letters, spaces, dots and hyphens";
    public static final String PHONE_MESSAGE = "Enter a phone number with 7 to 15 digits, like 077 123 4567";
    public static final String EMAIL_MESSAGE = "Enter a full email address, like name@example.com";
    public static final String CODE_MESSAGE = " can only have letters, numbers, spaces, dots, hyphens and slashes";
    public static final String TITLE_MESSAGE = " needs at least one letter or number";
}
