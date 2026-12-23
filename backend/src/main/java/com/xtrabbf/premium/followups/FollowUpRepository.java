package com.xtrabbf.premium.followups;

import com.xtrabbf.premium.users.User;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface FollowUpRepository extends JpaRepository<FollowUp, UUID> {

    /** onlyUser restricts to follow-ups on leads assigned to that employee. */
    @EntityGraph(attributePaths = {"lead", "assignedUser"})
    @Query("""
            select f from FollowUp f
            where f.status in :statuses and f.scheduledAt >= :from and f.scheduledAt < :to
              and (:onlyUser is null or f.lead.assignedUser.id = :onlyUser)
              and (:assignee is null or f.assignedUser.id = :assignee)""")
    Page<FollowUp> search(Collection<FollowUpStatus> statuses, Instant from, Instant to, UUID onlyUser, UUID assignee,
            Pageable page);

    @Query("""
            select count(f) from FollowUp f
            where f.status = com.xtrabbf.premium.followups.FollowUpStatus.PENDING
              and f.scheduledAt >= :from and f.scheduledAt < :to
              and (:onlyUser is null or f.lead.assignedUser.id = :onlyUser)""")
    long countPending(Instant from, Instant to, UUID onlyUser);

    @EntityGraph(attributePaths = {"lead", "assignedUser"})
    List<FollowUp> findByLeadIdOrderByScheduledAtDesc(UUID leadId);

    @EntityGraph(attributePaths = {"lead", "assignedUser"})
    Optional<FollowUp> findWithLeadById(UUID id);

    @Modifying
    @Query("""
            update FollowUp f set f.status = com.xtrabbf.premium.followups.FollowUpStatus.CANCELLED,
                   f.version = f.version + 1
            where f.lead.id = :leadId and f.status = com.xtrabbf.premium.followups.FollowUpStatus.PENDING""")
    int cancelPending(UUID leadId);

    @Modifying
    @Query("""
            update FollowUp f set f.assignedUser = :user, f.version = f.version + 1
            where f.lead.id = :leadId and f.status = com.xtrabbf.premium.followups.FollowUpStatus.PENDING""")
    void reassignPending(UUID leadId, User user);

    @Modifying
    @Query("""
            update FollowUp f set f.note = null, f.version = f.version + 1,
                   f.status = case when f.status = com.xtrabbf.premium.followups.FollowUpStatus.PENDING
                              then com.xtrabbf.premium.followups.FollowUpStatus.CANCELLED else f.status end
            where f.lead.id = :leadId""")
    void eraseForLead(UUID leadId);
}
