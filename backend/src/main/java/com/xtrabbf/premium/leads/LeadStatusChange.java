package com.xtrabbf.premium.leads;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "lead_status_history")
public class LeadStatusChange {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private UUID leadId;
    @Enumerated(EnumType.STRING)
    private LeadStatus previousStatus;
    @Enumerated(EnumType.STRING)
    private LeadStatus newStatus;
    private UUID changedBy;
    private String note;
    private Instant changedAt = Instant.now();
}
