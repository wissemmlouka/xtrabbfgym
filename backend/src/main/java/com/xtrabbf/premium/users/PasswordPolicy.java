package com.xtrabbf.premium.users;

import com.xtrabbf.premium.common.ApiException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

final class PasswordPolicy {

    private static final int MIN = 12;
    /** BCrypt ignores everything past 72 bytes. */
    private static final int MAX_BYTES = 72;

    private PasswordPolicy() {
    }

    static void check(String field, String password, String email) {
        if (password.length() < MIN) {
            throw ApiException.invalid(field, "Au moins " + MIN + " caractères.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            throw ApiException.invalid(field, "Au plus " + MAX_BYTES + " caractères.");
        }
        String lower = password.toLowerCase(Locale.ROOT);
        if (lower.contains(email.toLowerCase(Locale.ROOT).split("@")[0]) || lower.chars().distinct().count() < 5) {
            throw ApiException.invalid(field, "Trop facile à deviner : variez les caractères et n’utilisez pas votre adresse e-mail.");
        }
    }
}
