package com.xtrabbf.premium.leads;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface LeadActivityRepository extends JpaRepository<LeadActivity, UUID> {

    @EntityGraph(attributePaths = "user")
    Page<LeadActivity> findByLeadIdOrderByCreatedAtDescIdDesc(UUID leadId, Pageable page);

    /** Free text may contain personal details, so anonymisation removes it. */
    @Modifying
    @Query("update LeadActivity a set a.description = null where a.leadId = :leadId")
    void eraseDescriptions(UUID leadId);
}
