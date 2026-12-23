package com.xtrabbf.premium.testimonials;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.common.content.ContentService;
import com.xtrabbf.premium.media.ImageRef;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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
public class TestimonialService extends ContentService<Testimonial, TestimonialService.TestimonialInput, TestimonialService.TestimonialView> {

    private final TestimonialRepository repository;

    TestimonialService(TestimonialRepository repository, AuditService audit) {
        super(repository, audit, "TESTIMONIAL");
        this.repository = repository;
    }

    public record TestimonialInput(
            @NotBlank(message = "Indiquez le nom à afficher.") @Size(max = 80, message = "80 caractères au plus.") String displayName,
            @NotBlank(message = "Recopiez le témoignage.") @Size(max = 600, message = "600 caractères au plus.") String content,
            @Min(value = 1, message = "Entre 1 et 5.") @Max(value = 5, message = "Entre 1 et 5.") Short rating,
            @Size(max = 120, message = "120 caractères au plus.") String origin,
            @Pattern(regexp = ImageRef.PATTERN, message = ImageRef.MESSAGE) String photoUrl,
            boolean photoPermission,
            boolean consentConfirmed) {
    }

    public record TestimonialView(UUID id, String displayName, String content, Short rating, String origin,
            String photoUrl, boolean photoPermission, boolean consentConfirmed, boolean published, int sortOrder,
            Instant updatedAt) {
    }

    @Transactional(readOnly = true)
    public List<TestimonialView> published() {
        return repository.findByPublishedTrueOrderBySortOrderAscCreatedAtAsc().stream().map(this::toView).toList();
    }

    @Override
    protected Testimonial newEntity() {
        return new Testimonial();
    }

    @Override
    protected void apply(Testimonial e, TestimonialInput in) {
        e.setDisplayName(Texts.line(in.displayName()));
        e.setContent(Texts.block(in.content()));
        e.setRating(in.rating());
        e.setOrigin(Texts.line(in.origin()));
        e.setPhotoUrl(Texts.line(in.photoUrl()));
        e.setPhotoPermission(in.photoPermission());
        e.setConsentConfirmed(in.consentConfirmed());
    }

    @Override
    protected TestimonialView toView(Testimonial e) {
        return new TestimonialView(e.getId(), e.getDisplayName(), e.getContent(), e.getRating(), e.getOrigin(),
                e.getPhotoUrl(), e.isPhotoPermission(), e.isConsentConfirmed(), e.isPublished(), e.getSortOrder(),
                e.getUpdatedAt());
    }

    @Override
    protected Map<String, String> missingForPublication(Testimonial e) {
        Map<String, String> missing = new HashMap<>();
        if (!e.isConsentConfirmed()) {
            missing.put("consentConfirmed", "Confirmez que la personne a donné son accord.");
        }
        if (e.getPhotoUrl() != null && !e.isPhotoPermission()) {
            missing.put("photoPermission", "Confirmez l’accord pour la photo, ou retirez-la.");
        }
        require(missing, "origin", e.getOrigin(), "Indiquez d’où vient ce témoignage (avis Google, message reçu…).");
        return missing;
    }
}
