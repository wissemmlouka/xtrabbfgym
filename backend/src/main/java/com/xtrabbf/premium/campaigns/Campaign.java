package com.xtrabbf.premium.campaigns;

import com.xtrabbf.premium.common.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "campaigns")
public class Campaign extends BaseEntity {

    private String name;
    private String source;
    private String medium;
    /** Value of utm_campaign in the links of this campaign. */
    private String identifier;
    private LocalDate startDate;
    private LocalDate endDate;
    private boolean active = true;
}
