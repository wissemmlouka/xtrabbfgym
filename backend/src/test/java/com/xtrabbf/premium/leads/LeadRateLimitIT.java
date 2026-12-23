package com.xtrabbf.premium.leads;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.xtrabbf.premium.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

@TestPropertySource(properties = "app.lead-rate-limit.per-minute=3")
class LeadRateLimitIT extends IntegrationTest {

    @Test
    void limitsSubmissionsFromOneAddress() throws Exception {
        for (int i = 0; i < 3; i++) {
            submit(form("Amel", "20 123 45" + i)).andExpect(status().isCreated());
        }
        submit(form("Amel", "20 123 459")).andExpect(status().isTooManyRequests());
    }
}
