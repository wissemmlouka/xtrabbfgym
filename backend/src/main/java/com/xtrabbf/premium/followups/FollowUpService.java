package com.xtrabbf.premium.followups;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.auth.Permission;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.common.PageResponse;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.followups.FollowUpDtos.CreateFollowUp;
import com.xtrabbf.premium.followups.FollowUpDtos.FollowUpCounts;
import com.xtrabbf.premium.followups.FollowUpDtos.FollowUpView;
import com.xtrabbf.premium.followups.FollowUpDtos.UpdateFollowUp;
import com.xtrabbf.premium.leads.ActivityType;
import com.xtrabbf.premium.leads.Lead;
import com.xtrabbf.premium.leads.LeadAccess;
import com.xtrabbf.premium.leads.LeadTimeline;
import com.xtrabbf.premium.users.User;
import com.xtrabbf.premium.users.UserRepository;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FollowUpService {

    private static final Instant MIN = Instant.EPOCH;
    private static final Instant MAX = Instant.parse("9999-01-01T00:00:00Z");

    private final FollowUpRepository followUps;
    private final UserRepository users;
    private final LeadAccess access;
    private final LeadTimeline timeline;
    private final AppProperties app;

    @Transactional(readOnly = true)
    public PageResponse<FollowUpView> list(FollowUpBucket bucket, UUID assignee, int page, int size, CurrentUser me) {
        Instant now = Instant.now();
        Instant tomorrow = startOfTomorrow();
        Set<FollowUpStatus> pending = Set.of(FollowUpStatus.PENDING);
        PageRequest byDate = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100), Sort.by("scheduledAt", "id"));
        UUID scope = access.scope(me);
        Page<FollowUp> p = switch (bucket) {
            case OVERDUE -> followUps.search(pending, MIN, now, scope, assignee, byDate);
            case TODAY -> followUps.search(pending, now, tomorrow, scope, assignee, byDate);
            case UPCOMING -> followUps.search(pending, tomorrow, MAX, scope, assignee, byDate);
            case HISTORY -> followUps.search(Set.of(FollowUpStatus.DONE, FollowUpStatus.CANCELLED), MIN, MAX, scope,
                    assignee, byDate.withSort(Sort.by(Sort.Direction.DESC, "updatedAt", "id")));
        };
        return new PageResponse<>(p.map(FollowUpView::of).getContent(), p.getNumber(), p.getSize(), p.getTotalElements());
    }

    @Transactional(readOnly = true)
    public FollowUpCounts counts(CurrentUser me) {
        Instant now = Instant.now();
        Instant tomorrow = startOfTomorrow();
        UUID scope = access.scope(me);
        return new FollowUpCounts(followUps.countPending(MIN, now, scope), followUps.countPending(now, tomorrow, scope),
                followUps.countPending(tomorrow, MAX, scope));
    }

    @Transactional(readOnly = true)
    public List<FollowUpView> forLead(UUID leadId, CurrentUser me) {
        access.require(leadId, me);
        return followUps.findByLeadIdOrderByScheduledAtDesc(leadId).stream().map(FollowUpView::of).toList();
    }

    @Transactional
    public FollowUpView create(CreateFollowUp in, CurrentUser me) {
        Lead lead = access.require(in.leadId(), me);
        if (lead.getAnonymizedAt() != null) {
            throw ApiException.conflict("Ce prospect est anonymisé : il ne peut plus être relancé.");
        }
        requireFuture(in.scheduledAt());
        User author = users.findById(me.getId()).orElseThrow();
        FollowUp f = new FollowUp();
        f.setLead(lead);
        f.setScheduledAt(in.scheduledAt());
        f.setNote(Texts.block(in.note()));
        f.setAssignedUser(in.assignedUserId() == null
                ? lead.getAssignedUser() == null ? author : lead.getAssignedUser()
                : assignee(in.assignedUserId(), me));
        followUps.saveAndFlush(f);
        timeline.add(lead, author, ActivityType.FOLLOW_UP_SCHEDULED, describe(f));
        return FollowUpView.of(f);
    }

    @Transactional
    public FollowUpView update(UUID id, UpdateFollowUp in, CurrentUser me) {
        FollowUp f = followUps.findWithLeadById(id)
                .orElseThrow(() -> ApiException.notFound("Cette relance n’existe pas."));
        Lead lead = access.require(f.getLead().getId(), me);
        if (f.getStatus() != FollowUpStatus.PENDING) {
            throw ApiException.conflict("Cette relance est déjà terminée.");
        }
        User author = users.findById(me.getId()).orElseThrow();
        if (in.note() != null) {
            f.setNote(Texts.block(in.note()));
        }
        if (in.assignedUserId() != null) {
            f.setAssignedUser(assignee(in.assignedUserId(), me));
        }
        if (in.scheduledAt() != null && !in.scheduledAt().equals(f.getScheduledAt())) {
            requireFuture(in.scheduledAt());
            f.setScheduledAt(in.scheduledAt());
        }
        if (in.status() == FollowUpStatus.DONE || in.status() == FollowUpStatus.CANCELLED) {
            f.setStatus(in.status());
            f.setCompletedAt(in.status() == FollowUpStatus.DONE ? Instant.now() : null);
            timeline.add(lead, author, in.status() == FollowUpStatus.DONE ? ActivityType.FOLLOW_UP_DONE
                    : ActivityType.FOLLOW_UP_CANCELLED, f.getNote());
        } else {
            timeline.add(lead, author, ActivityType.FOLLOW_UP_UPDATED, describe(f));
        }
        followUps.flush();
        return FollowUpView.of(f);
    }

    private User assignee(UUID id, CurrentUser me) {
        if (!id.equals(me.getId()) && !me.can(Permission.LEADS_ASSIGN)) {
            throw ApiException.forbidden("Vous ne pouvez planifier des relances que pour vous.");
        }
        return users.findById(id).filter(User::isEnabled)
                .orElseThrow(() -> ApiException.invalid("assignedUserId", "Ce collaborateur n’est pas disponible."));
    }

    private static void requireFuture(Instant at) {
        if (at.isBefore(Instant.now().minus(Duration.ofMinutes(5)))) {
            throw ApiException.invalid("scheduledAt", "Choisissez une date à venir.");
        }
    }

    private String describe(FollowUp f) {
        String when = DateTimeFormatter.ofPattern("dd/MM/yyyy 'à' HH:mm").withZone(app.timezone()).format(f.getScheduledAt());
        return "Prévue le " + when + (f.getNote() == null ? "" : "\n" + f.getNote());
    }

    private Instant startOfTomorrow() {
        return LocalDate.now(app.timezone()).plusDays(1).atStartOfDay(app.timezone()).toInstant();
    }
}
