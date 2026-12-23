package com.xtrabbf.premium.settings;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.leads.PhoneNumbers;
import com.xtrabbf.premium.media.ImageRef;
import java.net.URI;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Checks and normalises a setting according to its type. An empty value is always allowed except for the phase. */
@Component
@RequiredArgsConstructor
class SettingValidator {

    private static final String EMAIL = "[^@\\s,]+@[^@\\s,]+\\.[^@\\s,]+";
    private static final Set<String> REQUIRED = Set.of("consent_version", "lead_retention_months", "hero_title",
            "cta_pre_launch", "cta_opening", "cta_operational", "club_name");

    private final ObjectMapper json;

    record Hours(List<Integer> days, String opens, String closes) {
    }

    String normalize(SiteSetting s, String raw) {
        String v = s.getType() == SiteSetting.Type.LONG_TEXT ? Texts.block(raw) : Texts.line(raw);
        if (v == null) {
            if (REQUIRED.contains(s.getKey()) || s.getType() == SiteSetting.Type.PHASE) {
                throw invalid(s, "Ce champ est obligatoire.");
            }
            return null;
        }
        if (v.length() > (s.getType() == SiteSetting.Type.TEXT ? 200 : 4000)) {
            throw invalid(s, "Ce texte est trop long.");
        }
        return switch (s.getType()) {
            case TEXT -> text(s, v);
            case LONG_TEXT -> v;
            case PHONE -> PhoneNumbers.normalize(v).orElseThrow(() -> invalid(s, "Numéro invalide."));
            case EMAIL -> check(s, v, v.matches(EMAIL), "Adresse e-mail invalide.");
            case EMAIL_LIST -> Arrays.stream(v.split("[,;\\s]+")).filter(e -> !e.isBlank())
                    .map(e -> check(s, e, e.matches(EMAIL), "Adresse e-mail invalide : " + e))
                    .collect(Collectors.joining(", "));
            case URL -> check(s, v, isHttps(v), "Le lien doit commencer par https://");
            case IMAGE -> check(s, v, ImageRef.isValid(v), "Choisissez une image depuis la bibliothèque.");
            case DATE -> date(s, v);
            case NUMBER -> check(s, v, v.matches("[1-9]\\d{0,2}"), "Indiquez un nombre entre 1 et 999.");
            case PHASE -> check(s, v, Set.of("PRE_LAUNCH", "OPENING", "OPERATIONAL").contains(v), "Phase inconnue.");
            case HOURS -> hours(s, v);
        };
    }

    /** Identifiers end up inside script tags of the public site, so their format is strict. */
    private static String text(SiteSetting s, String v) {
        return switch (s.getKey()) {
            case "ga4_measurement_id" -> check(s, v, v.matches("G-[A-Z0-9]{4,20}"), "Format attendu : G-XXXXXXXXXX.");
            case "meta_pixel_id" -> check(s, v, v.matches("\\d{8,20}"), "L’identifiant ne contient que des chiffres.");
            case "google_site_verification" -> check(s, v, v.matches("[A-Za-z0-9_-]{10,100}"), "Collez seulement le code, sans la balise.");
            case "consent_version" -> check(s, v, v.matches("[A-Za-z0-9._-]{1,30}"), "Lettres, chiffres et tirets, 30 caractères au plus.");
            default -> v;
        };
    }

    private String hours(SiteSetting s, String v) {
        try {
            Hours[] rows = json.readValue(v, Hours[].class);
            Set<Integer> seen = new HashSet<>();
            for (Hours h : rows) {
                if (h.days() == null || h.days().isEmpty() || h.opens() == null || h.closes() == null) {
                    throw invalid(s, "Chaque ligne doit avoir des jours, une ouverture et une fermeture.");
                }
                for (Integer d : h.days()) {
                    if (d == null || d < 1 || d > 7 || !seen.add(d)) {
                        throw invalid(s, "Un même jour apparaît dans deux lignes.");
                    }
                }
                if (!LocalTime.parse(h.closes()).isAfter(LocalTime.parse(h.opens()))) {
                    throw invalid(s, "La fermeture doit suivre l’ouverture.");
                }
            }
            return rows.length == 0 ? null : json.writeValueAsString(rows);
        } catch (JsonProcessingException | DateTimeParseException e) {
            throw invalid(s, "Horaires illisibles.");
        }
    }

    private static String date(SiteSetting s, String v) {
        try {
            return LocalDate.parse(v).toString();
        } catch (DateTimeParseException e) {
            throw invalid(s, "Date invalide.");
        }
    }

    private static boolean isHttps(String v) {
        try {
            URI u = URI.create(v);
            return "https".equals(u.getScheme()) && u.getHost() != null;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static String check(SiteSetting s, String v, boolean ok, String message) {
        if (!ok) {
            throw invalid(s, message);
        }
        return v;
    }

    private static ApiException invalid(SiteSetting s, String message) {
        return ApiException.invalid(s.getKey(), message);
    }
}
