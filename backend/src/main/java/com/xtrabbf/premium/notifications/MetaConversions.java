package com.xtrabbf.premium.notifications;

import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.leads.Lead;
import com.xtrabbf.premium.settings.SettingsService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

/**
 * Meta Conversions API. Inactive until META_CAPI_TOKEN and the pixel id are set, and only for people who accepted
 * advertising cookies. The event id equals the browser pixel's, so Meta counts the conversion once.
 */
@Component
public class MetaConversions {

    private final AppProperties app;
    private final SettingsService settings;
    private final RestClient http;

    MetaConversions(AppProperties app, SettingsService settings) {
        this.app = app;
        this.settings = settings;
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(Duration.ofSeconds(5));
        f.setReadTimeout(Duration.ofSeconds(8));
        this.http = RestClient.builder().requestFactory(f).baseUrl("https://graph.facebook.com").build();
    }

    boolean isConfigured() {
        return StringUtils.hasText(app.meta().capiToken()) && StringUtils.hasText(settings.value("meta_pixel_id"));
    }

    boolean send(Lead lead, Map<String, String> payload, Instant at) {
        if (!isConfigured() || !lead.isMarketingConsent()) {
            return false;
        }
        Map<String, Object> user = new HashMap<>();
        user.put("ph", List.of(sha256(lead.getPhoneNumber().replace("+", ""))));
        user.put("external_id", List.of(sha256(lead.getId().toString())));
        putIfPresent(user, "fbp", payload.get("fbp"));
        putIfPresent(user, "fbc", payload.get("fbc"));
        Map<String, Object> event = Map.of("event_name", payload.get("event"), "event_id", payload.get("eventId"),
                "event_time", at.getEpochSecond(), "action_source", "website", "event_source_url", app.siteUrl(),
                "user_data", user);
        Map<String, Object> body = new HashMap<>(Map.of("data", List.of(event)));
        putIfPresent(body, "test_event_code", app.meta().testEventCode());
        http.post().uri("/{version}/{pixel}/events", app.meta().graphVersion(), settings.value("meta_pixel_id"))
                .header("Authorization", "Bearer " + app.meta().capiToken())
                .contentType(MediaType.APPLICATION_JSON).body(body).retrieve().toBodilessEntity();
        return true;
    }

    private static void putIfPresent(Map<String, Object> map, String key, String value) {
        if (StringUtils.hasText(value)) {
            map.put(key, value);
        }
    }

    private static String sha256(String s) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
