package com.xtrabbf.premium.campaigns;

import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.common.Texts;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CampaignService {

    private static final String SLUG = "[A-Za-z0-9._-]+";
    private static final String SLUG_MESSAGE = "Lettres sans accent, chiffres, points et tirets uniquement.";

    private final CampaignRepository campaigns;
    private final JdbcTemplate jdbc;
    private final AppProperties app;

    public record CampaignInput(
            @NotBlank(message = "Donnez un nom à la campagne.") @Size(max = 120, message = "120 caractères au plus.") String name,
            @NotBlank(message = "Indiquez la source.") @Size(max = 80) @Pattern(regexp = SLUG, message = SLUG_MESSAGE) String source,
            @NotBlank(message = "Indiquez le support.") @Size(max = 80) @Pattern(regexp = SLUG, message = SLUG_MESSAGE) String medium,
            @NotBlank(message = "Indiquez l’identifiant.") @Size(max = 120) @Pattern(regexp = SLUG, message = SLUG_MESSAGE) String identifier,
            LocalDate startDate, LocalDate endDate, boolean active) {
    }

    public record CampaignView(UUID id, String name, String source, String medium, String identifier,
            LocalDate startDate, LocalDate endDate, boolean active, String trackingUrl, long leads, long qualified,
            long converted) {
    }

    private record Counts(long leads, long qualified, long converted) {
    }

    @Transactional(readOnly = true)
    public List<CampaignView> list() {
        Map<UUID, Counts> counts = new HashMap<>();
        jdbc.query("""
                select campaign_id, count(*) as leads,
                       count(*) filter (where status in ('INTERESTED', 'VISIT_BOOKED', 'CONVERTED')) as qualified,
                       count(*) filter (where status = 'CONVERTED') as converted
                from leads where campaign_id is not null group by campaign_id""",
                rs -> {
                    counts.put(rs.getObject(1, UUID.class), new Counts(rs.getLong(2), rs.getLong(3), rs.getLong(4)));
                });
        return campaigns.findAll().stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(c -> view(c, counts.getOrDefault(c.getId(), new Counts(0, 0, 0)))).toList();
    }

    @Transactional
    public CampaignView create(CampaignInput in) {
        Campaign c = new Campaign();
        apply(c, in);
        return view(campaigns.saveAndFlush(c), new Counts(0, 0, 0));
    }

    @Transactional
    public CampaignView update(UUID id, CampaignInput in) {
        Campaign c = get(id);
        apply(c, in);
        campaigns.flush();
        return list().stream().filter(v -> v.id().equals(id)).findFirst().orElseThrow();
    }

    /** Leads keep the campaign name they arrived with, so history survives. */
    @Transactional
    public void delete(UUID id) {
        campaigns.delete(get(id));
    }

    private Campaign get(UUID id) {
        return campaigns.findById(id).orElseThrow(() -> ApiException.notFound("Cette campagne n’existe pas."));
    }

    private static void apply(Campaign c, CampaignInput in) {
        if (in.startDate() != null && in.endDate() != null && in.endDate().isBefore(in.startDate())) {
            throw ApiException.invalid("endDate", "La fin doit suivre le début.");
        }
        c.setName(Texts.line(in.name()));
        c.setSource(in.source().toLowerCase(Locale.ROOT));
        c.setMedium(in.medium().toLowerCase(Locale.ROOT));
        c.setIdentifier(in.identifier());
        c.setStartDate(in.startDate());
        c.setEndDate(in.endDate());
        c.setActive(in.active());
    }

    private CampaignView view(Campaign c, Counts n) {
        String url = "%s/?utm_source=%s&utm_medium=%s&utm_campaign=%s".formatted(app.siteUrl().replaceAll("/$", ""),
                enc(c.getSource()), enc(c.getMedium()), enc(c.getIdentifier()));
        return new CampaignView(c.getId(), c.getName(), c.getSource(), c.getMedium(), c.getIdentifier(),
                c.getStartDate(), c.getEndDate(), c.isActive(), url, n.leads(), n.qualified(), n.converted());
    }

    private static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }
}
