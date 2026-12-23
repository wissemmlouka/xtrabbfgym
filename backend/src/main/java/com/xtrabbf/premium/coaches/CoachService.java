package com.xtrabbf.premium.coaches;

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
public class CoachService extends ContentService<Coach, CoachService.CoachInput, CoachService.CoachView> {

    private final CoachRepository repository;

    CoachService(CoachRepository repository, AuditService audit) {
        super(repository, audit, "COACH");
        this.repository = repository;
    }

    public record CoachInput(
            @NotBlank(message = "Indiquez le nom du coach.") @Size(max = 120, message = "120 caractères au plus.") String fullName,
            @Size(max = 120, message = "120 caractères au plus.") String title,
            @Size(max = 160, message = "160 caractères au plus.") String specialization,
            @Size(max = 800, message = "800 caractères au plus.") String biography,
            @Size(max = 20, message = "20 diplômes au plus.") List<@Size(max = 200, message = "200 caractères au plus.") String> qualifications,
            boolean qualificationsVerified,
            @Pattern(regexp = ImageRef.PATTERN, message = ImageRef.MESSAGE) String photoUrl) {
    }

    public record CoachView(UUID id, String fullName, String title, String specialization, String biography,
            List<String> qualifications, boolean qualificationsVerified, String photoUrl, boolean published,
            int sortOrder, Instant updatedAt) {
    }

    @Transactional(readOnly = true)
    public List<CoachView> published() {
        return repository.findByPublishedTrueOrderBySortOrderAscCreatedAtAsc().stream().map(this::toPublicView).toList();
    }

    @Override
    protected Coach newEntity() {
        return new Coach();
    }

    @Override
    protected void apply(Coach e, CoachInput in) {
        e.setFullName(Texts.line(in.fullName()));
        e.setTitle(Texts.line(in.title()));
        e.setSpecialization(Texts.line(in.specialization()));
        e.setBiography(Texts.block(in.biography()));
        e.setQualifications(Texts.lines(in.qualifications()));
        e.setQualificationsVerified(in.qualificationsVerified());
        e.setPhotoUrl(Texts.line(in.photoUrl()));
    }

    @Override
    protected CoachView toView(Coach e) {
        return new CoachView(e.getId(), e.getFullName(), e.getTitle(), e.getSpecialization(), e.getBiography(),
                Texts.list(e.getQualifications()), e.isQualificationsVerified(), e.getPhotoUrl(), e.isPublished(),
                e.getSortOrder(), e.getUpdatedAt());
    }

    @Override
    protected Map<String, String> missingForPublication(Coach e) {
        Map<String, String> missing = new HashMap<>();
        require(missing, "title", e.getTitle(), "Indiquez sa fonction avant de publier.");
        require(missing, "photoUrl", e.getPhotoUrl(), "Ajoutez sa photo avant de publier.");
        return missing;
    }

    /** Qualifications nobody has checked stay in the dashboard. */
    private CoachView toPublicView(Coach e) {
        CoachView v = toView(e);
        return v.qualificationsVerified() ? v : new CoachView(v.id(), v.fullName(), v.title(), v.specialization(),
                v.biography(), List.of(), false, v.photoUrl(), v.published(), v.sortOrder(), v.updatedAt());
    }
}
