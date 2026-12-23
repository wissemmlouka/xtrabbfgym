package com.xtrabbf.premium.followups;

import com.xtrabbf.premium.common.BaseEntity;
import com.xtrabbf.premium.leads.Lead;
import com.xtrabbf.premium.users.User;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "follow_ups")
public class FollowUp extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lead_id")
    private Lead lead;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_user_id")
    private User assignedUser;
    private Instant scheduledAt;
    @Enumerated(EnumType.STRING)
    private FollowUpStatus status = FollowUpStatus.PENDING;
    private String note;
    private Instant completedAt;
}
