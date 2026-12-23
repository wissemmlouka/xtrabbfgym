package com.xtrabbf.premium.content;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.PATCH;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.xtrabbf.premium.IntegrationTest;
import com.xtrabbf.premium.auth.CurrentUserService;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.StreamSupport;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

class ContentIT extends IntegrationTest {

    private static final String PLANS = "/api/admin/content/memberships";
    @Autowired private CurrentUserService currentUsers;

    private Map<String, Object> plan(String price) {
        Map<String, Object> m = new HashMap<>(Map.of("name", "Essai", "duration", "THREE_MONTHS", "benefits", List.of("Accès au plateau"), "recommended", false));
        m.put("price", price);
        return m;
    }

    @Test
    void nothingUnconfirmedIsPublicByDefault() throws Exception {
        for (String kind : List.of("activities", "memberships", "coaches", "gallery", "testimonials", "schedule")) {
            call(GET, "/api/public/" + kind, null, null).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
        }
        call(GET, "/api/public/site-settings", null, null).andExpect(jsonPath("$.demo", is(false)))
                .andExpect(jsonPath("$.values.hero_title").exists())
                .andExpect(jsonPath("$.values.phone").doesNotExist())
                .andExpect(jsonPath("$.values.opening_hours").doesNotExist())
                .andExpect(jsonPath("$.values.notification_emails").doesNotExist());
    }

    @Test
    void aPlanNeedsAPriceBeforeItCanBePublishedAndPriceChangesAreAudited() throws Exception {
        String id = read(call(POST, PLANS, plan(null), manager).andExpect(status().isCreated())).get("id").asText();
        call(PUT, PLANS + "/" + id + "/publication", Map.of("published", true), manager)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.price").exists());
        call(PUT, PLANS + "/" + id, plan("250.500"), manager).andExpect(status().isOk());
        call(PUT, PLANS + "/" + id + "/publication", Map.of("published", true), manager).andExpect(status().isOk());
        call(GET, "/api/public/memberships", null, null).andExpect(jsonPath("$[0].price", is(250.5)));
        call(PUT, PLANS + "/" + id, plan(null), manager).andExpect(status().isBadRequest());
        call(PUT, PLANS + "/" + id, plan("-1"), manager).andExpect(status().isBadRequest());
        assertThat(count("audit_logs where action = 'MEMBERSHIP_PRICE_CHANGED'")).isOne();
        call(DELETE, PLANS + "/" + id, null, manager).andExpect(status().isNoContent());
    }

    @Test
    void contentCanBeReordered() throws Exception {
        JsonNode list = read(call(GET, "/api/admin/content/faqs", null, manager));
        List<String> ids = StreamSupport.stream(list.spliterator(), false).map(n -> n.get("id").asText()).toList();
        call(PUT, "/api/admin/content/faqs/order", Map.of("ids", ids.reversed()), manager)
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id", is(ids.getLast())));
        call(PUT, "/api/admin/content/faqs/order", Map.of("ids", List.of(ids.getFirst())), manager).andExpect(status().isConflict());
        call(PUT, "/api/admin/content/faqs/order", Map.of("ids", ids), manager).andExpect(status().isOk());
    }

    @Test
    void unverifiedQualificationsStayPrivate() throws Exception {
        Map<String, Object> coach = new HashMap<>(Map.of("fullName", "Coach Test", "title", "Coach", "photoUrl", "/images/studio",
                "qualifications", List.of("Diplôme non vérifié"), "qualificationsVerified", false));
        String id = read(call(POST, "/api/admin/content/coaches", coach, manager)).get("id").asText();
        call(PUT, "/api/admin/content/coaches/" + id + "/publication", Map.of("published", true), manager).andExpect(status().isOk());
        call(GET, "/api/public/coaches", null, null).andExpect(jsonPath("$[0].qualifications", hasSize(0)));
        coach.put("qualificationsVerified", true);
        call(PUT, "/api/admin/content/coaches/" + id, coach, manager).andExpect(status().isOk());
        call(GET, "/api/public/coaches", null, null).andExpect(jsonPath("$[0].qualifications", hasItem("Diplôme non vérifié")));
        call(DELETE, "/api/admin/content/coaches/" + id, null, manager);
    }

    @Test
    void aTestimonialNeedsConsent() throws Exception {
        String id = read(call(POST, "/api/admin/content/testimonials", Map.of("displayName", "A.", "content", "Test",
                "origin", "Message", "photoPermission", false, "consentConfirmed", false), manager)).get("id").asText();
        call(PUT, "/api/admin/content/testimonials/" + id + "/publication", Map.of("published", true), manager)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.consentConfirmed").exists());
        call(DELETE, "/api/admin/content/testimonials/" + id, null, manager);
    }

    @Test
    void settingsAreValidatedAndHiddenUntilVerified() throws Exception {
        call(PATCH, "/api/admin/settings", Map.of("business_phase", "FERMÉ", "meta_pixel_id", "<script>"), manager)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.business_phase").exists())
                .andExpect(jsonPath("$.errors.meta_pixel_id").exists());
        call(PATCH, "/api/admin/settings", Map.of("phone", "71 000 111"), manager).andExpect(status().isOk());
        call(GET, "/api/public/site-settings", null, null).andExpect(jsonPath("$.values.phone").doesNotExist());
        call(PUT, "/api/admin/settings/phone/verification", Map.of("verified", true), manager).andExpect(status().isOk());
        call(GET, "/api/public/site-settings", null, null).andExpect(jsonPath("$.values.phone", is("+21671000111")));
        call(PATCH, "/api/admin/settings", Map.of("phone", "71 000 112"), manager).andExpect(status().isOk());
        call(GET, "/api/public/site-settings", null, null).andExpect(jsonPath("$.values.phone").doesNotExist());
        assertThat(count("audit_logs where action = 'SETTINGS_CHANGED'")).isEqualTo(2);
    }

    private org.springframework.test.web.servlet.ResultActions upload(byte[] bytes) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.multipart("/api/admin/media")
                .file(new MockMultipartFile("file", "photo.png", "image/png", bytes))
                .with(SecurityMockMvcRequestPostProcessors.user(currentUsers.loadUserByUsername(manager.getEmail())))
                .with(csrfPair()));
    }

    @Test
    void uploadsAreReencodedAndFakesRefused() throws Exception {
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(3000, 1500, BufferedImage.TYPE_INT_ARGB), "png", png);
        JsonNode stored = read(upload(png.toByteArray()).andExpect(status().isCreated()).andExpect(jsonPath("$.width", is(2400))));
        byte[] served = call(GET, "/api/public" + stored.get("url").asText(), null, null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(served).startsWith(0xFF, 0xD8);
        upload("<svg onload=alert(1)>".getBytes()).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code", is("IMAGE_UNREADABLE")));
    }
}
