package com.xtrabbf.premium.coaches;

import com.xtrabbf.premium.common.content.ContentEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "coaches")
public class Coach extends ContentEntity {

    private String fullName;
    private String title;
    private String specialization;
    private String biography;
    private String[] qualifications;
    private boolean qualificationsVerified;
    private String photoUrl;
}
