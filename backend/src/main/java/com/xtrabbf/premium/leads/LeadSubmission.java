package com.xtrabbf.premium.leads;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.domain.Persistable;

/** Remembers the key of each accepted form submission, so a browser retry never creates a second lead. */
@Getter
@NoArgsConstructor
@Entity
@Table(name = "lead_submissions")
public class LeadSubmission implements Persistable<UUID> {

    @Id
    private UUID submissionKey;
    private UUID leadId;
    private Instant createdAt = Instant.now();
    @Transient
    private boolean isNew = true;

    public LeadSubmission(UUID submissionKey, UUID leadId) {
        this.submissionKey = submissionKey;
        this.leadId = leadId;
    }

    @Override
    public UUID getId() {
        return submissionKey;
    }

    @PostLoad
    @PostPersist
    void stored() {
        isNew = false;
    }
}
