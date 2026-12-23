package com.xtrabbf.premium.settings;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import java.time.Instant;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SettingsService {

    private final SiteSettingRepository repository;
    private final SettingValidator validator;
    private final AuditService audit;
    private final AppProperties app;

    public record SettingView(String key, String value, SiteSetting.Type type, String group, String label,
            String helpText, boolean needsVerification, boolean verified, Instant updatedAt) {

        static SettingView of(SiteSetting s) {
            return new SettingView(s.getKey(), s.getValue(), s.getType(), s.getGroup(), s.getLabel(), s.getHelpText(),
                    s.isNeedsVerification(), s.isVerified(), s.getUpdatedAt());
        }
    }

    /** Unverified lists the keys shown in demo mode although management has not confirmed them. */
    public record PublicSettings(boolean demo, Map<String, String> values, List<String> unverified) {
    }

    @Transactional(readOnly = true)
    public List<SettingView> list() {
        return repository.findAllByOrderByGroupAscSortOrderAsc().stream().map(SettingView::of).toList();
    }

    /** Outside demo mode, a value awaiting verification is simply absent from the public site. */
    @Transactional(readOnly = true)
    public PublicSettings publicSettings() {
        Map<String, String> values = new TreeMap<>();
        List<SiteSetting> visible = repository.findByPublicSettingTrue().stream()
                .filter(s -> s.getValue() != null && (s.isVerified() || app.demoMode())).toList();
        visible.forEach(s -> values.put(s.getKey(), s.getValue()));
        return new PublicSettings(app.demoMode(), values,
                visible.stream().filter(s -> !s.isVerified()).map(SiteSetting::getKey).sorted().toList());
    }

    /** Saves the given keys together. Changing a value that needs verification puts it back to "to verify". */
    @Transactional
    public List<SettingView> update(Map<String, String> changes) {
        Map<String, String> errors = new TreeMap<>();
        Map<String, Object> audited = new HashMap<>();
        changes.forEach((key, raw) -> {
            SiteSetting s = get(key);
            try {
                String next = validator.normalize(s, raw);
                if (!Objects.equals(next, s.getValue())) {
                    audited.put(key, s.isPublicSetting() ? Map.of("from", String.valueOf(s.getValue()), "to",
                            String.valueOf(next)) : "modifié");
                    s.setValue(next);
                    s.setVerifiedAt(null);
                    s.setVerifiedBy(null);
                }
            } catch (ApiException e) {
                errors.putAll(e.getFieldErrors());
            }
        });
        if (!errors.isEmpty()) {
            throw ApiException.invalid(errors);
        }
        if (!audited.isEmpty()) {
            audit.record("SETTINGS_CHANGED", "SETTING", null, audited);
        }
        return list();
    }

    @Transactional
    public SettingView verify(String key, boolean verified, CurrentUser me) {
        SiteSetting s = get(key);
        if (!s.isNeedsVerification()) {
            throw ApiException.badRequest("NOT_VERIFIABLE", "Ce réglage n’a pas besoin d’être vérifié.");
        }
        if (verified && s.getValue() == null) {
            throw ApiException.invalid(key, "Renseignez la valeur avant de la confirmer.");
        }
        s.setVerifiedAt(verified ? Instant.now() : null);
        s.setVerifiedBy(verified ? me.getId() : null);
        audit.record(verified ? "SETTING_VERIFIED" : "SETTING_UNVERIFIED", "SETTING", key,
                Map.of("value", String.valueOf(s.getValue())));
        return SettingView.of(s);
    }

    @Transactional(readOnly = true)
    public String value(String key) {
        return repository.findById(key).map(SiteSetting::getValue).orElse(null);
    }

    public int retentionMonths() {
        return Integer.parseInt(Objects.requireNonNullElse(value("lead_retention_months"), "24"));
    }

    public List<String> notificationEmails() {
        String v = value("notification_emails");
        return v == null ? List.of() : Arrays.stream(v.split(",")).map(String::strip).toList();
    }

    private SiteSetting get(String key) {
        return repository.findById(key).orElseThrow(() -> ApiException.notFound("Réglage inconnu : " + key));
    }
}
