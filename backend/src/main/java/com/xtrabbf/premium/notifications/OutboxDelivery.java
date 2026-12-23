package com.xtrabbf.premium.notifications;

import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.leads.Lead;
import com.xtrabbf.premium.leads.LeadRepository;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxDelivery {

    private static final int MAX_ATTEMPTS = 8;

    private final OutboxRepository outbox;
    private final LeadRepository leads;
    private final LeadMailer mailer;
    private final MetaConversions meta;

    /** Delivers one message; false when the queue is empty. */
    @Transactional
    public boolean deliverNext() {
        OutboxMessage m = outbox.claimNext().orElse(null);
        if (m == null) {
            return false;
        }
        Lead lead = leads.findById(m.getLeadId()).orElse(null);
        try {
            boolean sent = lead != null && lead.getAnonymizedAt() == null && switch (m.getKind()) {
                case NEW_LEAD_EMAIL -> mailer.send(lead, Boolean.parseBoolean(m.getPayload().get("returning")));
                case META_EVENT -> meta.send(lead, m.getPayload(), m.getCreatedAt());
            };
            m.setStatus(sent ? OutboxMessage.Status.SENT : OutboxMessage.Status.SKIPPED);
            m.setProcessedAt(Instant.now());
            m.setPayload(null);
        } catch (RuntimeException e) {
            m.setAttempts(m.getAttempts() + 1);
            m.setLastError(Texts.truncate(e.getClass().getSimpleName() + ": " + e.getMessage(), 500));
            if (m.getAttempts() >= MAX_ATTEMPTS) {
                m.setStatus(OutboxMessage.Status.FAILED);
                m.setPayload(null);
                log.error("Giving up on {} {} after {} attempts", m.getKind(), m.getId(), m.getAttempts(), e);
            } else {
                // 1, 2, 4 ... 64 minutes
                m.setNextAttemptAt(Instant.now().plus(Duration.ofMinutes(1L << (m.getAttempts() - 1))));
                log.warn("Delivery of {} {} failed (attempt {}): {}", m.getKind(), m.getId(), m.getAttempts(), e.getMessage());
            }
        }
        return true;
    }
}
