package com.xtrabbf.premium.media;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.domain.Persistable;

@Getter
@Setter
@Entity
@Table(name = "media_assets")
public class MediaAsset implements Persistable<UUID> {

    @Id
    private UUID id;
    private String originalName;
    private int width;
    private int height;
    private long sizeBytes;
    private UUID uploadedBy;
    private Instant createdAt = Instant.now();
    @Transient
    private boolean isNew = true;

    @PostLoad
    @PostPersist
    void stored() {
        isNew = false;
    }
}
