package com.xtrabbf.premium.common.content;

import com.xtrabbf.premium.common.BaseEntity;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;

/** Website content that management drafts, publishes and orders. */
@Getter
@Setter
@MappedSuperclass
public abstract class ContentEntity extends BaseEntity {

    private boolean published;
    private int sortOrder;
}
