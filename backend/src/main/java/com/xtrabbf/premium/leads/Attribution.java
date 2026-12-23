package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.common.Texts;
import java.net.URI;
import java.util.Locale;
import java.util.Map;

/** Where a lead came from: UTM parameters first, then the referring site, otherwise "direct". */
record Attribution(String source, String medium, String campaign, String landingPage, String referrer) {

    private static final Map<String, String> SEARCH = Map.of("google.", "google", "bing.", "bing", "duckduckgo.",
            "duckduckgo", "yahoo.", "yahoo");
    private static final Map<String, String> SOCIAL = Map.of("instagram.com", "instagram", "facebook.com", "facebook",
            "fb.com", "facebook", "tiktok.com", "tiktok", "linkedin.com", "linkedin", "youtube.com", "youtube", "t.co",
            "x", "whatsapp.com", "whatsapp");

    static Attribution resolve(String utmSource, String utmMedium, String utmCampaign, String landingPage,
            String referrer, String siteUrl) {
        String landing = Texts.truncate(Texts.line(landingPage), 300);
        String ref = stripQuery(Texts.line(referrer));
        String source = clean(utmSource);
        String medium = clean(utmMedium);
        String host = host(ref);
        if (source == null && host != null && !host.equals(host(siteUrl))) {
            String bare = host.startsWith("www.") ? host.substring(4) : host;
            for (var e : SOCIAL.entrySet()) {
                if (bare.equals(e.getKey()) || bare.endsWith("." + e.getKey())) {
                    source = e.getValue();
                    medium = medium == null ? "social" : medium;
                }
            }
            for (var e : SEARCH.entrySet()) {
                if (source == null && (bare.startsWith(e.getKey()) || bare.contains("." + e.getKey()))) {
                    source = e.getValue();
                    medium = medium == null ? "organic" : medium;
                }
            }
            if (source == null) {
                source = Texts.truncate(bare, 80);
                medium = medium == null ? "referral" : medium;
            }
        }
        return new Attribution(source == null ? "direct" : source, medium,
                Texts.truncate(Texts.line(utmCampaign), 120), landing, Texts.truncate(ref, 300));
    }

    private static String clean(String s) {
        String v = Texts.line(s);
        return v == null ? null : Texts.truncate(v.toLowerCase(Locale.ROOT), 80);
    }

    /** Query strings of other sites may hold personal data: only origin and path are kept. */
    private static String stripQuery(String url) {
        return url == null ? null : url.split("[?#]", 2)[0];
    }

    private static String host(String url) {
        try {
            String h = url == null ? null : URI.create(url).getHost();
            return h == null ? null : h.toLowerCase(Locale.ROOT);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
