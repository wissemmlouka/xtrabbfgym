package com.xtrabbf.premium.gallery;

import com.xtrabbf.premium.common.content.ContentEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "gallery_images")
public class GalleryImage extends ContentEntity {

    private String title;
    private String caption;
    private String altText;
    private String imageUrl;
    private boolean illustrative;
}
