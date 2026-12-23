package com.xtrabbf.premium.memberships;

import com.xtrabbf.premium.common.content.ContentEntity;
import com.xtrabbf.premium.leads.MembershipDuration;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "membership_plans")
public class MembershipPlan extends ContentEntity {

    private String name;
    @Enumerated(EnumType.STRING)
    private MembershipDuration duration;
    private BigDecimal price;
    private String[] benefits;
    private String conditions;
    private boolean recommended;
    private String ctaLabel;
}
