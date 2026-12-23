package com.xtrabbf.premium.leads;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface LeadRepository extends JpaRepository<Lead, UUID> {

    @EntityGraph(attributePaths = {"assignedUser", "campaign"})
    Optional<Lead> findWithDetailsById(UUID id);

    Optional<Lead> findFirstByPhoneNumberAndStatusNotInOrderByCreatedAtDesc(String phone, Collection<LeadStatus> closed);

    /** Serialises submissions for one phone number until the transaction ends. */
    @Query(value = "select 1 from (select pg_advisory_xact_lock(hashtextextended(:phone, 0))) l", nativeQuery = true)
    Integer lockPhone(String phone);

    @Query("""
            select l.id from Lead l
            where l.anonymizedAt is null and coalesce(l.lastInteractionAt, l.createdAt) < :before and l.createdAt < :before""")
    List<UUID> findIdsPastRetention(Instant before);

    boolean existsByDemoTrue();
}
