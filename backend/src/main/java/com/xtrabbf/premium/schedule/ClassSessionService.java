package com.xtrabbf.premium.schedule;

import com.xtrabbf.premium.activities.ActivityRepository;
import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.coaches.CoachRepository;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.content.ContentService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClassSessionService extends ContentService<ClassSession, ClassSessionService.ClassSessionInput, ClassSessionService.ClassSessionView> {

    private final ClassSessionRepository repository;
    private final ActivityRepository activities;
    private final CoachRepository coaches;

    ClassSessionService(ClassSessionRepository repository, AuditService audit, ActivityRepository activities, CoachRepository coaches) {
        super(repository, audit, "CLASS_SESSION");
        this.repository = repository;
        this.activities = activities;
        this.coaches = coaches;
    }

    public record ClassSessionInput(
            @NotNull(message = "Choisissez une activité.") UUID activityId,
            UUID coachId,
            @Min(value = 1, message = "Choisissez un jour.") @Max(value = 7, message = "Choisissez un jour.") short dayOfWeek,
            @NotNull(message = "Indiquez l’heure de début.") LocalTime startTime,
            @Min(value = 5, message = "Au moins 5 minutes.") @Max(value = 300, message = "Au plus 300 minutes.") int durationMinutes,
            @NotNull(message = "Choisissez une disponibilité.") SessionAvailability availability) {
    }

    public record ClassSessionView(UUID id, UUID activityId, String activityName, UUID coachId, String coachName,
            short dayOfWeek, LocalTime startTime, int durationMinutes, SessionAvailability availability,
            boolean published, int sortOrder, Instant updatedAt) {
    }

    @Transactional(readOnly = true)
    public List<ClassSessionView> published() {
        return repository.findVisible().stream().map(this::toPublicView).toList();
    }

    @Override
    protected ClassSession newEntity() {
        return new ClassSession();
    }

    @Override
    protected void apply(ClassSession e, ClassSessionInput in) {
        e.setActivity(activities.findById(in.activityId())
                .orElseThrow(() -> ApiException.invalid("activityId", "Cette activité n’existe plus.")));
        e.setCoach(in.coachId() == null ? null : coaches.findById(in.coachId())
                .orElseThrow(() -> ApiException.invalid("coachId", "Ce coach n’existe plus.")));
        e.setDayOfWeek(in.dayOfWeek());
        e.setStartTime(in.startTime());
        e.setDurationMinutes(in.durationMinutes());
        e.setAvailability(in.availability());
    }

    @Override
    protected ClassSessionView toView(ClassSession e) {
        return new ClassSessionView(e.getId(), e.getActivity().getId(), e.getActivity().getName(),
                e.getCoach() == null ? null : e.getCoach().getId(),
                e.getCoach() == null ? null : e.getCoach().getFullName(), e.getDayOfWeek(), e.getStartTime(),
                e.getDurationMinutes(), e.getAvailability(), e.isPublished(), e.getSortOrder(), e.getUpdatedAt());
    }

    @Override
    protected Map<String, String> missingForPublication(ClassSession e) {
        Map<String, String> missing = new HashMap<>();
        if (!e.getActivity().isPublished()) {
            missing.put("activityId", "Publiez d’abord l’activité.");
        }
        return missing;
    }

    /** A coach whose profile is not published is not named in the timetable either. */
    private ClassSessionView toPublicView(ClassSession e) {
        ClassSessionView v = toView(e);
        return e.getCoach() == null || e.getCoach().isPublished() ? v : new ClassSessionView(v.id(), v.activityId(),
                v.activityName(), null, null, v.dayOfWeek(), v.startTime(), v.durationMinutes(), v.availability(),
                v.published(), v.sortOrder(), v.updatedAt());
    }
}
