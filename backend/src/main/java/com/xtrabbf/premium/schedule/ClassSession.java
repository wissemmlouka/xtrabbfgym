package com.xtrabbf.premium.schedule;

import com.xtrabbf.premium.activities.Activity;
import com.xtrabbf.premium.coaches.Coach;
import com.xtrabbf.premium.common.content.ContentEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "class_sessions")
public class ClassSession extends ContentEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "activity_id")
    private Activity activity;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "coach_id")
    private Coach coach;
    private short dayOfWeek;
    private LocalTime startTime;
    private int durationMinutes;
    @Enumerated(EnumType.STRING)
    private SessionAvailability availability;
}
