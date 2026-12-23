package com.xtrabbf.premium.leads;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class AttributionTest {

    private static Attribution from(String source, String medium, String referrer) {
        return Attribution.resolve(source, medium, "ete", "/?utm_source=x", referrer, "https://club.example");
    }

    @Test
    void utmParametersWinOverTheReferrer() {
        Attribution a = from("Instagram", "Paid_Social", "https://www.google.com/search?q=gym");
        assertThat(a.source()).isEqualTo("instagram");
        assertThat(a.medium()).isEqualTo("paid_social");
    }

    @ParameterizedTest
    @CsvSource(value = {"https://www.google.tn/,google,organic", "https://l.instagram.com/?u=x,instagram,social",
            "https://lm.facebook.com/l.php,facebook,social", "https://blog.example.org/post?id=3,blog.example.org,referral",
            "https://club.example/contact,direct,NULL", "NULL,direct,NULL", "not a url,direct,NULL"}, nullValues = "NULL")
    void fallsBackToTheReferringSite(String referrer, String source, String medium) {
        Attribution a = from(null, null, referrer);
        assertThat(a.source()).isEqualTo(source);
        assertThat(a.medium()).isEqualTo(medium);
    }

    @Test
    void dropsTheQueryStringOfOtherSites() {
        assertThat(from(null, null, "https://mail.example.org/read?user=nadia").referrer())
                .isEqualTo("https://mail.example.org/read");
    }
}
