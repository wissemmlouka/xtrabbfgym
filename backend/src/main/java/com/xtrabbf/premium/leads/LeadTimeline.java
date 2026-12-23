package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.users.User;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Appends to a lead's history. Entries are never edited. */
@Component
@RequiredArgsConstructor
public class LeadTimeline {

    private final LeadActivityRepository activities;

    @Transactional(propagation = Propagation.MANDATORY)
    public LeadActivity add(Lead lead, User author, ActivityType type, String description) {
        return add(lead, author, type, description, null, null);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public LeadActivity add(Lead lead, User author, ActivityType type, String description, LeadStatus from,
            LeadStatus to) {
        LeadActivity a = new LeadActivity();
        a.setLeadId(lead.getId());
        a.setUser(author);
        a.setActivityType(type);
        a.setDescription(description);
        a.setPreviousStatus(from);
        a.setNewStatus(to);
        if (author != null) {
            lead.setLastInteractionAt(Instant.now());
        }
        return activities.save(a);
    }
}
