package com.xtrabbf.premium.leads;

import com.google.i18n.phonenumbers.NumberParseException;
import com.google.i18n.phonenumbers.PhoneNumberUtil;
import com.google.i18n.phonenumbers.PhoneNumberUtil.PhoneNumberFormat;
import java.util.Optional;

public final class PhoneNumbers {

    private static final PhoneNumberUtil UTIL = PhoneNumberUtil.getInstance();

    private PhoneNumbers() {
    }

    /** Returns the E.164 form. A number without a country code is read as Tunisian. */
    public static Optional<String> normalize(String input) {
        if (input == null || input.isBlank() || input.length() > 40) {
            return Optional.empty();
        }
        try {
            var number = UTIL.parse(input, "TN");
            // parse() accepts letters ("vanity" numbers) and extensions: neither is a number we can call back.
            if (!UTIL.isValidNumber(number) || number.hasExtension() || input.chars().anyMatch(Character::isLetter)) {
                return Optional.empty();
            }
            return Optional.of(UTIL.format(number, PhoneNumberFormat.E164));
        } catch (NumberParseException e) {
            return Optional.empty();
        }
    }
}
