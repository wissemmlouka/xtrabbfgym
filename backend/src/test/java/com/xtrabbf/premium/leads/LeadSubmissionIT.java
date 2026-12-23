package com.xtrabbf.premium.leads;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.xtrabbf.premium.IntegrationTest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class LeadSubmissionIT extends IntegrationTest {

    @Test
    void storesTheLeadWithItsConsentHistoryAndNotification() throws Exception {
        Map<String, Object> f = form("  Amel   Ben Salah ", "20 123 456");
        f.put("fitnessObjective", "MUSCLE_GAIN");
        f.put("preferredMembershipDuration", "TWELVE_MONTHS");
        submit(f).andExpect(status().isCreated()).andExpect(jsonPath("$.firstName", is("Amel")));

        Map<String, Object> row = db.queryForMap("select * from leads");
        assertThat(row).containsEntry("full_name", "Amel Ben Salah").containsEntry("phone_number", "+21620123456")
                .containsEntry("status", "NEW").containsEntry("fitness_objective", "MUSCLE_GAIN")
                .containsEntry("consent_version", "2026-12").containsEntry("source", "direct");
        assertThat(row.get("consent_timestamp")).isNotNull();
        assertThat(count("lead_status_history where new_status = 'NEW'")).isOne();
        assertThat(count("lead_activities where activity_type = 'CREATED'")).isOne();
        assertThat(count("outbox_messages where kind = 'NEW_LEAD_EMAIL' and status = 'PENDING'")).isOne();
    }

    @Test
    void rejectsInvalidFormsWithFrenchMessagesAndStoresNothing() throws Exception {
        Map<String, Object> f = form("A", "20 123 456");
        f.put("consent", false);
        submit(f).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code", is("VALIDATION")))
                .andExpect(jsonPath("$.errors.fullName").exists()).andExpect(jsonPath("$.errors.consent").exists());
        submit(form("Amel", "123")).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.phoneNumber").exists());
        assertThat(count("leads")).isZero();
    }

    /** Behind a proxy the API sees another host than the one in the visitor's address bar. */
    @Test
    void acceptsTheSiteItselfAndNoOtherOrigin() throws Exception {
        for (var expected : Map.of("http://localhost:4321", 201, "https://elsewhere.example", 403).entrySet()) {
            mvc.perform(post("/api/public/leads").header("Origin", expected.getKey())
                    .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(form("Amel", "20 123 456"))))
                    .andExpect(status().is(expected.getValue()));
        }
        assertThat(count("leads")).isOne();
    }

    @Test
    void refusesTheHoneypotWithoutPretendingItWorked() throws Exception {
        Map<String, Object> f = form("Robot", "20 123 456");
        f.put("website", "https://spam.example");
        submit(f).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code", is("REJECTED")));
        assertThat(count("leads")).isZero();
    }

    @Test
    void sendingTheSameFormTwiceCreatesOneLead() throws Exception {
        Map<String, Object> f = form("Amel", "20 123 456");
        submit(f).andExpect(status().isCreated());
        submit(f).andExpect(status().isCreated());
        assertThat(count("leads")).isOne();
        assertThat(count("lead_activities")).isOne();
        assertThat(count("outbox_messages")).isOne();
    }

    @Test
    void simultaneousRequestsFromOnePhoneCreateOneLead() throws Exception {
        try (ExecutorService pool = Executors.newFixedThreadPool(6)) {
            List<Callable<Integer>> jobs = java.util.stream.IntStream.range(0, 6).<Callable<Integer>>mapToObj(
                    i -> () -> submit(form("Amel", "20 123 456")).andReturn().getResponse().getStatus()).toList();
            for (var r : pool.invokeAll(jobs)) {
                assertThat(r.get()).isEqualTo(201);
            }
        }
        assertThat(count("leads")).isOne();
        assertThat(count("lead_activities where activity_type = 'RESUBMITTED'")).isEqualTo(5);
    }

    @Test
    void aNewRequestAfterALostLeadOpensANewOne() throws Exception {
        newLead("Amel", "20 123 456");
        db.update("update leads set status = 'LOST'");
        submit(form("Amel bis", "+216 20 123 456")).andExpect(status().isCreated());
        assertThat(count("leads")).isEqualTo(2);
    }

    @Test
    void linksTheLeadToTheMatchingCampaign() throws Exception {
        UUID campaign = UUID.randomUUID();
        db.update("insert into campaigns (id, name, source, medium, identifier) values (?, 'Rentrée', 'instagram', 'story', 'rentree')", campaign);
        Map<String, Object> f = form("Amel", "20 123 456");
        f.put("origin", Map.of("utmSource", "Instagram", "utmMedium", "story", "utmCampaign", "RENTREE", "landingPage", "/?utm_source=Instagram"));
        submit(f).andExpect(status().isCreated());
        assertThat(db.queryForMap("select campaign_id, source, medium, campaign_name from leads"))
                .containsEntry("campaign_id", campaign).containsEntry("source", "instagram")
                .containsEntry("campaign_name", "RENTREE");
    }
}
