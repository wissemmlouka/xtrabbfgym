package com.xtrabbf.premium.testimonials;

import com.xtrabbf.premium.common.content.ContentEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "testimonials")
public class Testimonial extends ContentEntity {

    private String displayName;
    private String content;
    private Short rating;
    private String origin;
    private String photoUrl;
    private boolean photoPermission;
    private boolean consentConfirmed;
}
