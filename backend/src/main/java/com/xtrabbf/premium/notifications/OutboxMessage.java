package com.xtrabbf.premium.notifications;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Getter
@Setter
@Entity
@Table(name = "outbox_messages")
public class OutboxMessage {

    public enum Kind { NEW_LEAD_EMAIL, META_EVENT }

    public enum Status { PENDING, SENT, SKIPPED, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Enumerated(EnumType.STRING)
    private Kind kind;
    private UUID leadId;
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> payload;
    @Enumerated(EnumType.STRING)
    private Status status = Status.PENDING;
    private int attempts;
    private Instant nextAttemptAt = Instant.now();
    private String lastError;
    private Instant createdAt = Instant.now();
    private Instant processedAt;
}
