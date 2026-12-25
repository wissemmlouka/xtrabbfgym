package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.leads.LeadDtos.LeadRow;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.UncheckedIOException;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Semicolon-separated UTF-8 with BOM: opens correctly in a French Excel. */
@Component
@RequiredArgsConstructor
class LeadCsvExporter {

    private static final Map<LeadStatus, String> STATUS = Map.of(LeadStatus.NEW, "Nouveau", LeadStatus.CONTACTED,
            "Contacté", LeadStatus.INTERESTED, "Intéressé", LeadStatus.VISIT_BOOKED, "Visite prévue",
            LeadStatus.CONVERTED, "Converti", LeadStatus.LOST, "Perdu");
    private static final Map<FitnessObjective, String> OBJECTIVE = Map.of(FitnessObjective.MUSCLE_GAIN,
            "Prise de muscle", FitnessObjective.STRENGTH, "Force", FitnessObjective.WEIGHT_LOSS, "Perte de poids", FitnessObjective.ENDURANCE,
            "Cardio et endurance", FitnessObjective.FITNESS, "Remise en forme", FitnessObjective.WELLBEING,
            "Bien-être général", FitnessObjective.OTHER, "Autre");
    private static final Map<MembershipDuration, String> DURATION = Map.of(MembershipDuration.ONE_MONTH, "1 mois",
            MembershipDuration.THREE_MONTHS, "3 mois", MembershipDuration.SIX_MONTHS, "6 mois",
            MembershipDuration.TWELVE_MONTHS, "12 mois", MembershipDuration.UNDECIDED, "Pas encore décidé");

    private final LeadQueries queries;
    private final AppProperties app;

    void write(LeadSearch search, UUID scope, OutputStream out) throws IOException {
        DateTimeFormatter date = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(app.timezone());
        Writer w = new OutputStreamWriter(out, StandardCharsets.UTF_8);
        w.write('\uFEFF');
        line(w, "Nom", "Téléphone", "Objectif", "Abonnement souhaité", "Source", "Support", "Campagne", "Attribué à",
                "Statut", "Créé le", "Dernier échange", "Prochaine relance");
        try {
            queries.stream(search, scope, r -> {
                try {
                    line(w, r.fullName(), r.phoneNumber(), label(OBJECTIVE, r.fitnessObjective()),
                            label(DURATION, r.preferredMembershipDuration()), r.source(), r.medium(), r.campaignName(),
                            r.assignedUserName(), STATUS.get(r.status()), format(date, r.createdAt()),
                            format(date, r.lastInteractionAt()), format(date, r.nextFollowUpAt()));
                } catch (IOException e) {
                    throw new UncheckedIOException(e);
                }
            });
        } catch (UncheckedIOException e) {
            throw e.getCause();
        }
        w.flush();
    }

    private static <K> String label(Map<K, String> labels, K key) {
        return key == null ? null : labels.get(key);
    }

    private static String format(DateTimeFormatter f, Instant i) {
        return i == null ? null : f.format(i);
    }

    private static void line(Writer w, String... cells) throws IOException {
        w.write(Stream.of(cells).map(LeadCsvExporter::cell).collect(Collectors.joining(";")));
        w.write("\r\n");
    }

    /** A value starting with = + - @ would run as a formula in a spreadsheet, so it is prefixed with a quote. */
    static String cell(String v) {
        if (v == null) {
            return "";
        }
        boolean formula = v.matches("(?s)^[=+\\-@\\t\\r].*") && !v.matches("^\\+\\d+$");
        return '"' + (formula ? "'" : "") + v.replace("\"", "\"\"") + '"';
    }
}
