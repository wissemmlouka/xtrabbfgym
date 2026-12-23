package com.xtrabbf.premium.faqs;

import com.xtrabbf.premium.common.content.ContentEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "faqs")
public class Faq extends ContentEntity {

    private String question;
    private String answer;
}
