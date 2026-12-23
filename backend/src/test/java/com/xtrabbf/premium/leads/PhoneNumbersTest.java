package com.xtrabbf.premium.leads;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class PhoneNumbersTest {

    @ParameterizedTest
    @CsvSource({"20 123 456,+21620123456", "+216 55 755 093,+21655755093", "00216 98.123.456,+21698123456",
            "71 123 456,+21671123456", "+33 6 12 34 56 78,+33612345678"})
    void acceptsTunisianAndInternationalNumbers(String input, String expected) {
        assertThat(PhoneNumbers.normalize(input)).contains(expected);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "123", "2012345", "201234567", "+216 11 111 111", "20 GYM 456", "+33 6 12 34"})
    void rejectsNumbersNobodyCanCall(String input) {
        assertThat(PhoneNumbers.normalize(input)).isEmpty();
    }
}
