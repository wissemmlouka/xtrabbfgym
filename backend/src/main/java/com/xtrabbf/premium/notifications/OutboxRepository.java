package com.xtrabbf.premium.notifications;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface OutboxRepository extends JpaRepository<OutboxMessage, UUID> {

    /** Skips rows another instance is already delivering. */
    @Query(value = """
            select * from outbox_messages where status = 'PENDING' and next_attempt_at <= now()
            order by next_attempt_at limit 1 for update skip locked""", nativeQuery = true)
    Optional<OutboxMessage> claimNext();
}
