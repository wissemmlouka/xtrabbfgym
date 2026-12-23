package com.xtrabbf.premium.activities;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.common.content.ContentService;
import com.xtrabbf.premium.leads.FitnessObjective;
import com.xtrabbf.premium.media.ImageRef;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ActivityService extends ContentService<Activity, ActivityService.ActivityInput, ActivityService.ActivityView> {

    private final ActivityRepository repository;

    ActivityService(ActivityRepository repository, AuditService audit) {
        super(repository, audit, "ACTIVITY");
        this.repository = repository;
    }

    public record ActivityInput(
            @NotBlank(message = "Donnez un nom à l’activité.") @Size(max = 80, message = "80 caractères au plus.") String name,
            @Size(max = 600, message = "600 caractères au plus.") String description,
            @NotNull(message = "Choisissez une catégorie.") ActivityCategory category,
            List<@NotNull FitnessObjective> objectives,
            @Pattern(regexp = ImageRef.PATTERN, message = ImageRef.MESSAGE) String imageUrl,
            boolean illustrative,
            @NotNull(message = "Choisissez une disponibilité.") ActivityAvailability availability,
            @Size(max = 200, message = "200 caractères au plus.") String scheduleNote) {
    }

    public record ActivityView(UUID id, String name, String description, ActivityCategory category,
            List<FitnessObjective> objectives, String imageUrl, boolean illustrative,
            ActivityAvailability availability, String scheduleNote, boolean published, int sortOrder,
            Instant updatedAt) {
    }

    @Transactional(readOnly = true)
    public List<ActivityView> published() {
        return repository.findByPublishedTrueOrderBySortOrderAscCreatedAtAsc().stream().map(this::toView).toList();
    }

    @Override
    protected Activity newEntity() {
        return new Activity();
    }

    @Override
    protected void apply(Activity e, ActivityInput in) {
        e.setName(Texts.line(in.name()));
        e.setDescription(Texts.block(in.description()));
        e.setCategory(in.category());
        e.setObjectives(in.objectives() == null ? new String[0]
                : in.objectives().stream().distinct().map(Enum::name).toArray(String[]::new));
        e.setImageUrl(Texts.line(in.imageUrl()));
        e.setIllustrative(in.illustrative());
        e.setAvailability(in.availability());
        e.setScheduleNote(Texts.line(in.scheduleNote()));
    }

    @Override
    protected ActivityView toView(Activity e) {
        return new ActivityView(e.getId(), e.getName(), e.getDescription(), e.getCategory(),
                Stream.of(e.getObjectives()).map(FitnessObjective::valueOf).toList(), e.getImageUrl(),
                e.isIllustrative(), e.getAvailability(), e.getScheduleNote(), e.isPublished(), e.getSortOrder(),
                e.getUpdatedAt());
    }

    @Override
    protected Map<String, String> missingForPublication(Activity e) {
        Map<String, String> missing = new HashMap<>();
        require(missing, "description", e.getDescription(), "Ajoutez une description avant de publier.");
        require(missing, "imageUrl", e.getImageUrl(), "Ajoutez une image avant de publier.");
        return missing;
    }
}
