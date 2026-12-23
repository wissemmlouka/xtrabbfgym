package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.auth.Permission;
import com.xtrabbf.premium.common.ApiException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Single place that decides which leads an employee can see. */
@Component
@RequiredArgsConstructor
public class LeadAccess {

    private final LeadRepository leads;

    /** Null means no restriction. */
    public UUID scope(CurrentUser user) {
        return user.can(Permission.LEADS_READ_ALL) ? null : user.getId();
    }

    /** Answers "not found" for someone else's lead, so ids cannot be probed. */
    public Lead require(UUID leadId, CurrentUser user) {
        Lead lead = leads.findWithDetailsById(leadId)
                .orElseThrow(() -> ApiException.notFound("Ce prospect n’existe pas ou ne vous est pas attribué."));
        UUID scope = scope(user);
        if (scope != null && (lead.getAssignedUser() == null || !scope.equals(lead.getAssignedUser().getId()))) {
            throw ApiException.notFound("Ce prospect n’existe pas ou ne vous est pas attribué.");
        }
        return lead;
    }
}
