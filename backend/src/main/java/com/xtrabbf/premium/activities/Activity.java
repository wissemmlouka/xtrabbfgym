package com.xtrabbf.premium.activities;

import com.xtrabbf.premium.common.content.ContentEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "activities")
public class Activity extends ContentEntity {

    private String name;
    private String description;
    @Enumerated(EnumType.STRING)
    private ActivityCategory category;
    private String[] objectives = {};
    private String imageUrl;
    private boolean illustrative;
    @Enumerated(EnumType.STRING)
    private ActivityAvailability availability;
    private String scheduleNote;
}
