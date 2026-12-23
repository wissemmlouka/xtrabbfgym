package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.PageResponse;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.followups.FollowUpRepository;
import com.xtrabbf.premium.leads.LeadDtos.ActivityView;
import com.xtrabbf.premium.leads.LeadDtos.AddActivity;
import com.xtrabbf.premium.leads.LeadDtos.ChangeStatus;
import com.xtrabbf.premium.leads.LeadDtos.LeadView;
import com.xtrabbf.premium.leads.LeadDtos.RetentionStatus;
import com.xtrabbf.premium.notifications.LeadNotifier;
import com.xtrabbf.premium.settings.SettingsService;
import com.xtrabbf.premium.users.User;
import com.xtrabbf.premium.users.UserRepository;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LeadService {

    /** Entries an employee can add by hand; every other type is written by the system. */
    private static final Set<ActivityType> MANUAL = EnumSet.of(ActivityType.NOTE, ActivityType.CALL, ActivityType.WHATSAPP);

    private final LeadRepository leads;
    private final LeadActivityRepository activities;
    private final LeadStatusChangeRepository history;
    private final FollowUpRepository followUps;
    private final UserRepository users;
    private final LeadAccess access;
    private final LeadTimeline timeline;
    private final LeadNotifier notifier;
    private final AuditService audit;
    private final SettingsService settings;

    @Transactional(readOnly = true)
    public LeadView get(UUID id, CurrentUser me) {
        return view(access.require(id, me));
    }

    @Transactional
    public LeadView changeStatus(UUID id, ChangeStatus in, CurrentUser me) {
        Lead lead = access.require(id, me);
        if (lead.getVersion() != in.version()) {
            throw ApiException.conflict("Ce prospect vient d’être modifié par quelqu’un d’autre. Rechargez la fiche.");
        }
        LeadStatus from = lead.getStatus();
        LeadStatus to = in.status();
        if (from == to) {
            throw ApiException.badRequest("SAME_STATUS", "Le prospect a déjà ce statut.");
        }
        User author = users.getReferenceById(me.getId());
        String note = Texts.block(in.note());
        lead.setStatus(to);
        timeline.add(lead, author, ActivityType.STATUS_CHANGED, note, from, to);
        LeadStatusChange change = new LeadStatusChange();
        change.setLeadId(id);
        change.setPreviousStatus(from);
        change.setNewStatus(to);
        change.setChangedBy(me.getId());
        change.setNote(note);
        history.save(change);
        audit.record("LEAD_STATUS_CHANGED", "LEAD", id, Map.of("from", from, "to", to));
        if (to.isClosed() && followUps.cancelPending(id) > 0) {
            timeline.add(lead, author, ActivityType.FOLLOW_UP_CANCELLED, "Relances en attente annulées : dossier clos.");
        }
        if (to == LeadStatus.CONVERTED) {
            notifier.leadConverted(lead);
        }
        leads.flush();
        return view(lead);
    }

    @Transactional
    public LeadView assign(UUID id, UUID userId, CurrentUser me) {
        Lead lead = access.require(id, me);
        User target = userId == null ? null : users.findById(userId).filter(User::isEnabled)
                .orElseThrow(() -> ApiException.invalid("userId", "Ce collaborateur n’est pas disponible."));
        User before = lead.getAssignedUser();
        lead.setAssignedUser(target);
        timeline.add(lead, users.getReferenceById(me.getId()), ActivityType.ASSIGNED,
                target == null ? "Attribution retirée" : "Attribué à " + target.getFullName());
        followUps.reassignPending(id, target);
        Map<String, Object> details = new HashMap<>();
        details.put("from", before == null ? null : before.getFullName());
        details.put("to", target == null ? null : target.getFullName());
        audit.record("LEAD_ASSIGNED", "LEAD", id, details);
        leads.flush();
        return view(leads.findWithDetailsById(id).orElseThrow());
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivityView> activities(UUID id, int page, int size, CurrentUser me) {
        access.require(id, me);
        Page<LeadActivity> p = activities.findByLeadIdOrderByCreatedAtDescIdDesc(id,
                PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100)));
        return new PageResponse<>(p.map(ActivityView::of).getContent(), p.getNumber(), p.getSize(), p.getTotalElements());
    }

    @Transactional
    public ActivityView addActivity(UUID id, AddActivity in, CurrentUser me) {
        Lead lead = access.require(id, me);
        if (!MANUAL.contains(in.type())) {
            throw ApiException.invalid("type", "Ce type d’échange ne peut pas être saisi à la main.");
        }
        String text = Texts.block(in.description());
        if (in.type() == ActivityType.NOTE && text == null) {
            throw ApiException.invalid("description", "Écrivez votre note.");
        }
        return ActivityView.of(timeline.add(lead, users.findById(me.getId()).orElseThrow(), in.type(), text));
    }

    /** Keeps the row for statistics and removes everything that identifies the person. Irreversible. */
    @Transactional
    public LeadView anonymize(UUID id, CurrentUser me) {
        Lead lead = access.require(id, me);
        erase(lead, users.getReferenceById(me.getId()));
        audit.record("LEAD_ANONYMIZED", "LEAD", id, null);
        leads.flush();
        return view(leads.findWithDetailsById(id).orElseThrow());
    }

    @Transactional
    public void delete(UUID id, CurrentUser me) {
        leads.delete(access.require(id, me));
        audit.record("LEAD_DELETED", "LEAD", id, null);
    }

    @Transactional(readOnly = true)
    public RetentionStatus retention() {
        int months = settings.retentionMonths();
        return new RetentionStatus(months, leads.findIdsPastRetention(cutoff(months)).size());
    }

    @Transactional
    public int anonymizeExpired(CurrentUser me) {
        int months = settings.retentionMonths();
        List<UUID> ids = leads.findIdsPastRetention(cutoff(months));
        User author = users.getReferenceById(me.getId());
        leads.findAllById(ids).forEach(l -> erase(l, author));
        if (!ids.isEmpty()) {
            audit.record("LEADS_RETENTION_APPLIED", "LEAD", null, Map.of("count", ids.size(), "months", months));
        }
        return ids.size();
    }

    private static Instant cutoff(int months) {
        return Instant.now().atOffset(ZoneOffset.UTC).minusMonths(months).toInstant();
    }

    private void erase(Lead lead, User author) {
        if (lead.getAnonymizedAt() != null) {
            return;
        }
        timeline.add(lead, author, ActivityType.ANONYMIZED, null);
        lead.setFullName("Prospect anonymisé");
        lead.setPhoneNumber(null);
        lead.setEmail(null);
        lead.setMessage(null);
        lead.setLandingPage(null);
        lead.setReferrer(null);
        lead.setMarketingConsent(false);
        lead.setAnonymizedAt(Instant.now());
        leads.flush();
        activities.eraseDescriptions(lead.getId());
        history.eraseNotes(lead.getId());
        followUps.eraseForLead(lead.getId());
    }

    private LeadView view(Lead lead) {
        return LeadView.of(lead, history.findByLeadIdOrderByChangedAtAsc(lead.getId()));
    }
}
