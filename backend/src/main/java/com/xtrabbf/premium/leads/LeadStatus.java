package com.xtrabbf.premium.leads;

public enum LeadStatus {
    NEW, CONTACTED, INTERESTED, VISIT_BOOKED, CONVERTED, LOST;

    /** A closed lead no longer needs follow-up; a new request from the same person opens a new lead. */
    public boolean isClosed() {
        return this == CONVERTED || this == LOST;
    }
}
