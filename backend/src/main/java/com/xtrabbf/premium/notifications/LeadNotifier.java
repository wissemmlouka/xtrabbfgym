package com.xtrabbf.premium.notifications;

import com.xtrabbf.premium.leads.Lead;
import com.xtrabbf.premium.leads.LeadDtos.Origin;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Queues messages in the caller's transaction. A mail or Meta outage can therefore never lose or delay a lead. */
@Component
@RequiredArgsConstructor
public class LeadNotifier {

    private final OutboxRepository outbox;
    private final MetaConversions meta;

    @Transactional(propagation = Propagation.MANDATORY)
    public void leadReceived(Lead lead, boolean returning, UUID submissionId, Origin origin) {
        queue(OutboxMessage.Kind.NEW_LEAD_EMAIL, lead, Map.of("returning", String.valueOf(returning)));
        // One conversion per lead: a repeated request is not a new one.
        if (!returning && lead.isMarketingConsent() && meta.isConfigured()) {
            Map<String, String> payload = new HashMap<>();
            payload.put("event", "Lead");
            payload.put("eventId", submissionId.toString());
            payload.put("fbp", origin.fbp());
            payload.put("fbc", origin.fbc());
            queue(OutboxMessage.Kind.META_EVENT, lead, payload);
        }
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void leadConverted(Lead lead) {
        if (lead.isMarketingConsent() && meta.isConfigured()) {
            queue(OutboxMessage.Kind.META_EVENT, lead,
                    Map.of("event", "membership_conversion", "eventId", "converted-" + lead.getId()));
        }
    }

    private void queue(OutboxMessage.Kind kind, Lead lead, Map<String, String> payload) {
        if (lead.isDemo()) {
            return;
        }
        OutboxMessage m = new OutboxMessage();
        m.setKind(kind);
        m.setLeadId(lead.getId());
        m.setPayload(payload);
        outbox.save(m);
    }
}
