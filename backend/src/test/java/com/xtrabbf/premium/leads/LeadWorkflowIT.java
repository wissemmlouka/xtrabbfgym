package com.xtrabbf.premium.leads;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.PATCH;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.xtrabbf.premium.IntegrationTest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class LeadWorkflowIT extends IntegrationTest {

    private Map<String, Object> to(LeadStatus s, UUID lead) {
        return Map.of("status", s, "note", "Appel de 10 minutes", "version", version(lead));
    }

    @Test
    void aStatusChangeIsRecordedEverywhere() throws Exception {
        UUID lead = newLead("Amel", "20 123 456");
        call(PATCH, "/api/admin/leads/" + lead + "/status", to(LeadStatus.CONTACTED, lead), manager)
                .andExpect(status().isOk()).andExpect(jsonPath("$.status", is("CONTACTED")))
                .andExpect(jsonPath("$.statusHistory", hasSize(2)));

        assertThat(db.queryForMap("select previous_status, new_status, changed_by, note from lead_status_history where previous_status is not null"))
                .containsEntry("previous_status", "NEW").containsEntry("new_status", "CONTACTED")
                .containsEntry("changed_by", manager.getId()).containsEntry("note", "Appel de 10 minutes");
        assertThat(count("audit_logs where action = 'LEAD_STATUS_CHANGED' and user_id = ?", manager.getId())).isOne();
        call(GET, "/api/admin/leads/" + lead + "/activities", null, manager)
                .andExpect(jsonPath("$.items[0].type", is("STATUS_CHANGED")))
                .andExpect(jsonPath("$.items[0].userName", is("manager")));
        call(GET, "/api/admin/dashboard", null, manager).andExpect(jsonPath("$.byStatus.CONTACTED", is(1)))
                .andExpect(jsonPath("$.byStatus.NEW", is(0)));
    }

    @Test
    void refusesAStaleOrIdenticalStatusChange() throws Exception {
        UUID lead = newLead("Amel", "20 123 456");
        Map<String, Object> change = to(LeadStatus.CONTACTED, lead);
        call(PATCH, "/api/admin/leads/" + lead + "/status", change, manager).andExpect(status().isOk());
        call(PATCH, "/api/admin/leads/" + lead + "/status", change, manager).andExpect(status().isConflict());
        call(PATCH, "/api/admin/leads/" + lead + "/status", to(LeadStatus.CONTACTED, lead), manager)
                .andExpect(status().isBadRequest());
        assertThat(count("lead_status_history")).isEqualTo(2);
    }

    @Test
    void anAgentOnlySeesAssignedLeads() throws Exception {
        UUID mine = newLead("Amel", "20 123 456");
        UUID other = newLead("Bilel", "20 123 457");
        assignTo(mine, agent);
        assignTo(other, otherAgent);

        call(GET, "/api/admin/leads", null, agent).andExpect(jsonPath("$.total", is(1)))
                .andExpect(jsonPath("$.items[0].id", is(mine.toString())));
        call(GET, "/api/admin/leads?assignedUserId=" + otherAgent.getId(), null, agent).andExpect(jsonPath("$.total", is(0)));
        call(GET, "/api/admin/leads/" + mine, null, agent).andExpect(status().isOk());
        call(GET, "/api/admin/leads/" + other, null, agent).andExpect(status().isNotFound());
        call(GET, "/api/admin/leads/" + other + "/activities", null, agent).andExpect(status().isNotFound());
        call(PATCH, "/api/admin/leads/" + other + "/status", to(LeadStatus.LOST, other), agent).andExpect(status().isNotFound());
        call(POST, "/api/admin/follow-ups", Map.of("leadId", other, "scheduledAt", Instant.now().plus(1, ChronoUnit.DAYS)), agent)
                .andExpect(status().isNotFound());
        call(GET, "/api/admin/follow-ups/by-lead/" + other, null, agent).andExpect(status().isNotFound());
        call(GET, "/api/admin/dashboard", null, agent).andExpect(jsonPath("$.total", is(1)));
    }

    @Test
    void listFiltersSortsAndPages() throws Exception {
        for (int i = 0; i < 7; i++) {
            newLead("Client " + i, "20 123 45" + i);
        }
        db.update("update leads set status = 'LOST' where full_name in ('Client 1', 'Client 2')");
        call(GET, "/api/admin/leads?size=3&page=2&sort=fullName&direction=asc", null, manager)
                .andExpect(jsonPath("$.total", is(7))).andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].fullName", is("Client 6")));
        call(GET, "/api/admin/leads?status=LOST", null, manager).andExpect(jsonPath("$.total", is(2)));
        call(GET, "/api/admin/leads?q=123 453", null, manager).andExpect(jsonPath("$.items[0].fullName", is("Client 3")));
        call(GET, "/api/admin/leads?q=client 4", null, manager).andExpect(jsonPath("$.total", is(1)));
        call(GET, "/api/admin/leads?q=%25", null, manager).andExpect(jsonPath("$.total", is(0)));
        call(GET, "/api/admin/leads?from=2000-01-01&to=2000-12-31", null, manager).andExpect(jsonPath("$.total", is(0)));
        call(GET, "/api/admin/leads?sort=id;drop table leads", null, manager).andExpect(status().isOk());
    }

    @Test
    void assignmentIsLoggedAndMovesPendingFollowUps() throws Exception {
        UUID lead = newLead("Amel", "20 123 456");
        JsonNode f = read(call(POST, "/api/admin/follow-ups",
                Map.of("leadId", lead, "scheduledAt", Instant.now().plus(2, ChronoUnit.DAYS), "note", "Rappeler"), manager)
                .andExpect(status().isCreated()));
        assertThat(f.get("assignedUserName").asText()).isEqualTo("manager");
        call(PATCH, "/api/admin/leads/" + lead + "/assignment", Map.of("userId", agent.getId()), manager)
                .andExpect(status().isOk()).andExpect(jsonPath("$.assignedUserName", is("agent")));
        assertThat(count("follow_ups where assigned_user_id = ?", agent.getId())).isOne();
        call(PATCH, "/api/admin/leads/" + lead + "/assignment", Collections.singletonMap("userId", null), manager)
                .andExpect(status().isOk());
        assertThat(count("audit_logs where action = 'LEAD_ASSIGNED'")).isEqualTo(2);
    }

    @Test
    void followUpsMoveFromOverdueToHistory() throws Exception {
        UUID lead = newLead("Amel", "20 123 456");
        call(POST, "/api/admin/follow-ups", Map.of("leadId", lead, "scheduledAt", "2020-01-01T10:00:00Z"), manager)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.scheduledAt").exists());
        JsonNode f = read(call(POST, "/api/admin/follow-ups",
                Map.of("leadId", lead, "scheduledAt", Instant.now().plus(3, ChronoUnit.DAYS)), manager));
        call(GET, "/api/admin/follow-ups?bucket=UPCOMING", null, manager).andExpect(jsonPath("$.total", is(1)));
        db.update("update follow_ups set scheduled_at = now() - interval '1 day'");
        call(GET, "/api/admin/follow-ups/counts", null, manager).andExpect(jsonPath("$.overdue", is(1)));
        call(PATCH, "/api/admin/follow-ups/" + f.get("id").asText(), Map.of("status", "DONE", "note", "Joint"), manager)
                .andExpect(status().isOk());
        call(GET, "/api/admin/follow-ups?bucket=HISTORY", null, manager).andExpect(jsonPath("$.items[0].status", is("DONE")));
        call(PATCH, "/api/admin/follow-ups/" + f.get("id").asText(), Map.of("status", "DONE"), manager)
                .andExpect(status().isConflict());
    }

    @Test
    void closingALeadCancelsItsPendingFollowUps() throws Exception {
        UUID lead = newLead("Amel", "20 123 456");
        call(POST, "/api/admin/follow-ups", Map.of("leadId", lead, "scheduledAt", Instant.now().plus(3, ChronoUnit.DAYS)), manager);
        call(PATCH, "/api/admin/leads/" + lead + "/status", to(LeadStatus.CONVERTED, lead), manager).andExpect(status().isOk());
        assertThat(count("follow_ups where status = 'CANCELLED'")).isOne();
        call(GET, "/api/admin/dashboard", null, manager).andExpect(jsonPath("$.conversionRate", is(1.0)));
    }

    @Test
    void anonymisationRemovesEverythingPersonal() throws Exception {
        Map<String, Object> form = form("Amel Ben Salah", "20 123 456");
        form.put("message", "Je suis Amel, asthmatique");
        submit(form);
        UUID lead = db.queryForObject("select id from leads", UUID.class);
        call(POST, "/api/admin/leads/" + lead + "/activities", Map.of("type", "NOTE", "description", "Amel préfère le soir"), manager)
                .andExpect(status().isCreated());
        call(POST, "/api/admin/follow-ups", Map.of("leadId", lead, "scheduledAt", Instant.now().plus(3, ChronoUnit.DAYS), "note", "Amel"), manager);

        call(POST, "/api/admin/leads/" + lead + "/anonymize", null, manager).andExpect(status().isForbidden());
        call(POST, "/api/admin/leads/" + lead + "/anonymize", null, admin).andExpect(status().isOk())
                .andExpect(jsonPath("$.anonymized", is(true)));
        String dump = String.join(" ", db.queryForList("select l::text from leads l union all select a::text from lead_activities a union all select f::text from follow_ups f union all select h::text from lead_status_history h", String.class));
        assertThat(dump).doesNotContain("Amel").doesNotContain("20123456");
        assertThat(count("audit_logs where action = 'LEAD_ANONYMIZED'")).isOne();
    }

    @Test
    void retentionOnlyTouchesOldLeads() throws Exception {
        newLead("Ancien", "20 123 456");
        newLead("Recent", "20 123 457");
        db.update("update leads set created_at = now() - interval '25 months' where full_name = 'Ancien'");
        call(GET, "/api/admin/leads/retention", null, admin).andExpect(jsonPath("$.expiredLeads", is(1)));
        call(POST, "/api/admin/leads/retention/apply", null, admin).andExpect(jsonPath("$.anonymized", is(1)));
        assertThat(count("leads where anonymized_at is null and full_name = 'Recent'")).isOne();
        assertThat(count("leads where full_name = 'Ancien'")).isZero();
    }

    @Test
    void deletingALeadLeavesOnlyTheAuditEntry() throws Exception {
        UUID lead = newLead("Amel", "20 123 456");
        call(DELETE, "/api/admin/leads/" + lead, null, admin).andExpect(status().isNoContent());
        assertThat(count("leads")).isZero();
        assertThat(count("lead_activities")).isZero();
        assertThat(count("audit_logs where action = 'LEAD_DELETED' and entity_id = ?", lead.toString())).isOne();
    }

    @Test
    void csvExportNeedsThePermissionAndIsAudited() throws Exception {
        newLead("Amel", "20 123 456");
        call(GET, "/api/admin/leads/export", null, agent).andExpect(status().isForbidden());
        String csv = call(GET, "/api/admin/leads/export", null, manager).andExpect(status().isOk()).andReturn()
                .getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).startsWith("\uFEFF\"Nom\"").contains("\"Amel\";\"+21620123456\"").contains("\"Nouveau\"");
        assertThat(count("audit_logs where action = 'LEADS_EXPORTED'")).isOne();
    }
}
