package com.xtrabbf.premium.leads;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Filters of the lead table. "unassigned" wins over assignedUserId. */
public record LeadSearch(String q, List<LeadStatus> status, String source, UUID campaignId, UUID assignedUserId,
        Boolean unassigned, LocalDate from, LocalDate to, String sort, String direction, Integer page, Integer size) {
}
