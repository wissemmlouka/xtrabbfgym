package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.campaigns.Campaign;
import com.xtrabbf.premium.common.BaseEntity;
import com.xtrabbf.premium.users.User;
import jakarta.persistence.Column;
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
@Table(name = "leads")
public class Lead extends BaseEntity {

    private String fullName;
    private String phoneNumber;
    private String email;
    @Enumerated(EnumType.STRING)
    private RequestType requestType = RequestType.LAUNCH_OFFER;
    @Enumerated(EnumType.STRING)
    private FitnessObjective fitnessObjective;
    @Enumerated(EnumType.STRING)
    private MembershipDuration preferredMembershipDuration;
    private String message;
    @Enumerated(EnumType.STRING)
    private LeadStatus status = LeadStatus.NEW;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_user_id")
    private User assignedUser;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campaign_id")
    private Campaign campaign;
    private String source;
    private String medium;
    private String campaignName;
    private String landingPage;
    private String referrer;
    private boolean consentGiven;
    private Instant consentTimestamp;
    private String consentVersion;
    private boolean marketingConsent;
    @Column(name = "is_demo")
    private boolean demo;
    private Instant lastInteractionAt;
    private Instant anonymizedAt;
}
