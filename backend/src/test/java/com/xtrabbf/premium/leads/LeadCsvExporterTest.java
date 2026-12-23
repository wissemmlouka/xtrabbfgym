package com.xtrabbf.premium.leads;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LeadCsvExporterTest {

    @ParameterizedTest
    @CsvSource(quoteCharacter = '`', value = {"Amel;`\"Amel\"`", "=1+1;`\"'=1+1\"`", "@SUM(A1);`\"'@SUM(A1)\"`",
            "+21620123456;`\"+21620123456\"`", "+1+cmd;`\"'+1+cmd\"`", "`a\"b`;`\"a\"\"b\"`"}, delimiter = ';')
    void quotesCellsAndDefusesFormulas(String value, String expected) {
        assertThat(LeadCsvExporter.cell(value)).isEqualTo(expected);
    }
}
