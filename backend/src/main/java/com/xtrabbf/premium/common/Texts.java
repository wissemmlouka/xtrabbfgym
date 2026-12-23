package com.xtrabbf.premium.common;

import java.util.Arrays;
import java.util.List;

public final class Texts {

    private Texts() {
    }

    /** Trims and collapses inner whitespace; blank becomes null. */
    public static String line(String s) {
        return s == null || s.isBlank() ? null : s.strip().replaceAll("\\s+", " ");
    }

    /** Trims but keeps line breaks; blank becomes null. */
    public static String block(String s) {
        return s == null || s.isBlank() ? null : s.strip().replace("\r\n", "\n");
    }

    public static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }

    public static String[] lines(List<String> values) {
        return values == null ? new String[0]
                : values.stream().map(Texts::line).filter(v -> v != null).toArray(String[]::new);
    }

    public static List<String> list(String[] values) {
        return values == null ? List.of() : Arrays.asList(values);
    }
}
