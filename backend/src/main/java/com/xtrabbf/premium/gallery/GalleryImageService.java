package com.xtrabbf.premium.gallery;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.common.content.ContentService;
import com.xtrabbf.premium.media.ImageRef;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GalleryImageService extends ContentService<GalleryImage, GalleryImageService.GalleryImageInput, GalleryImageService.GalleryImageView> {

    private final GalleryImageRepository repository;

    GalleryImageService(GalleryImageRepository repository, AuditService audit) {
        super(repository, audit, "GALLERY_IMAGE");
        this.repository = repository;
    }

    public record GalleryImageInput(
            @NotBlank(message = "Donnez un nom à l’espace.") @Size(max = 80, message = "80 caractères au plus.") String title,
            @Size(max = 240, message = "240 caractères au plus.") String caption,
            @Size(max = 240, message = "240 caractères au plus.") String altText,
            @Pattern(regexp = ImageRef.PATTERN, message = ImageRef.MESSAGE) String imageUrl,
            boolean illustrative) {
    }

    public record GalleryImageView(UUID id, String title, String caption, String altText, String imageUrl,
            boolean illustrative, boolean published, int sortOrder, Instant updatedAt) {
    }

    @Transactional(readOnly = true)
    public List<GalleryImageView> published() {
        return repository.findByPublishedTrueOrderBySortOrderAscCreatedAtAsc().stream().map(this::toView).toList();
    }

    @Override
    protected GalleryImage newEntity() {
        return new GalleryImage();
    }

    @Override
    protected void apply(GalleryImage e, GalleryImageInput in) {
        e.setTitle(Texts.line(in.title()));
        e.setCaption(Texts.line(in.caption()));
        e.setAltText(Texts.line(in.altText()));
        e.setImageUrl(Texts.line(in.imageUrl()));
        e.setIllustrative(in.illustrative());
    }

    @Override
    protected GalleryImageView toView(GalleryImage e) {
        return new GalleryImageView(e.getId(), e.getTitle(), e.getCaption(), e.getAltText(), e.getImageUrl(),
                e.isIllustrative(), e.isPublished(), e.getSortOrder(), e.getUpdatedAt());
    }

    @Override
    protected Map<String, String> missingForPublication(GalleryImage e) {
        Map<String, String> missing = new HashMap<>();
        require(missing, "imageUrl", e.getImageUrl(), "Ajoutez une image avant de publier.");
        require(missing, "altText", e.getAltText(), "Décrivez l’image pour les personnes malvoyantes.");
        return missing;
    }
}
