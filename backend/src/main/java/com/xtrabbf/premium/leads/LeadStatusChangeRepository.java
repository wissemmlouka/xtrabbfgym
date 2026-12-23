package com.xtrabbf.premium.leads;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface LeadStatusChangeRepository extends JpaRepository<LeadStatusChange, UUID> {

    List<LeadStatusChange> findByLeadIdOrderByChangedAtAsc(UUID leadId);

    @Modifying
    @Query("update LeadStatusChange c set c.note = null where c.leadId = :leadId")
    void eraseNotes(UUID leadId);
}
