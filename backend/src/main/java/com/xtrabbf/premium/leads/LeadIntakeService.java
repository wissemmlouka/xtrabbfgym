package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.campaigns.CampaignRepository;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.leads.LeadDtos.Origin;
import com.xtrabbf.premium.leads.LeadDtos.SubmitLead;
import com.xtrabbf.premium.leads.LeadDtos.SubmitResult;
import com.xtrabbf.premium.notifications.LeadNotifier;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Turns a website form into a lead. Everything below commits together or not at all. */
@Slf4j
@Service
@RequiredArgsConstructor
public class LeadIntakeService {

    private static final Origin NO_ORIGIN = new Origin(null, null, null, null, null, null, null);

    private final LeadRepository leads;
    private final LeadSubmissionRepository submissions;
    private final LeadStatusChangeRepository history;
    private final LeadTimeline timeline;
    private final CampaignRepository campaigns;
    private final LeadNotifier notifier;
    private final AppProperties app;

    @Transactional
    public SubmitResult submit(SubmitLead in) {
        String phone = PhoneNumbers.normalize(in.phoneNumber()).orElseThrow(() -> ApiException.invalid("phoneNumber",
                "Numéro invalide. Exemple : 20 123 456, ou +33 6 12 34 56 78 depuis l’étranger."));
        String name = Texts.line(in.fullName());
        SubmitResult result = new SubmitResult(in.submissionId(), name.split(" ")[0]);

        leads.lockPhone(phone);
        if (submissions.existsById(in.submissionId())) {
            return result;
        }
        Origin origin = in.origin() == null ? NO_ORIGIN : in.origin();
        Lead lead = leads.findFirstByPhoneNumberAndStatusNotInOrderByCreatedAtDesc(phone,
                List.of(LeadStatus.CONVERTED, LeadStatus.LOST)).orElse(null);
        boolean returning = lead != null;
        if (returning) {
            mergeRequest(lead, in);
        } else {
            lead = create(in, name, phone, origin);
        }
        submissions.save(new LeadSubmission(in.submissionId(), lead.getId()));
        notifier.leadReceived(lead, returning, in.submissionId(), origin);
        log.info("Lead {} {} from {}", lead.getId(), returning ? "updated" : "created", lead.getSource());
        return result;
    }

    private Lead create(SubmitLead in, String name, String phone, Origin o) {
        Attribution from = Attribution.resolve(o.utmSource(), o.utmMedium(), o.utmCampaign(), o.landingPage(),
                o.referrer(), app.siteUrl());
        Lead lead = new Lead();
        lead.setFullName(name);
        lead.setPhoneNumber(phone);
        lead.setRequestType(in.requestType() == null ? RequestType.LAUNCH_OFFER : in.requestType());
        lead.setFitnessObjective(in.fitnessObjective());
        lead.setPreferredMembershipDuration(in.preferredMembershipDuration());
        lead.setMessage(Texts.block(in.message()));
        lead.setSource(from.source());
        lead.setMedium(from.medium());
        lead.setCampaignName(from.campaign());
        lead.setLandingPage(from.landingPage());
        lead.setReferrer(from.referrer());
        if (from.campaign() != null) {
            lead.setCampaign(campaigns.findMatching(from.campaign(), from.source(), from.medium()).stream()
                    .findFirst().orElse(null));
        }
        recordConsent(lead, in);
        leads.saveAndFlush(lead);
        timeline.add(lead, null, ActivityType.CREATED, lead.getMessage());
        LeadStatusChange first = new LeadStatusChange();
        first.setLeadId(lead.getId());
        first.setNewStatus(LeadStatus.NEW);
        history.save(first);
        return lead;
    }

    /** The person wrote again while their lead is still open: keep one file and add to its history. */
    private void mergeRequest(Lead lead, SubmitLead in) {
        if (in.fitnessObjective() != null) {
            lead.setFitnessObjective(in.fitnessObjective());
        }
        if (in.preferredMembershipDuration() != null) {
            lead.setPreferredMembershipDuration(in.preferredMembershipDuration());
        }
        if (in.requestType() != null) {
            lead.setRequestType(in.requestType());
        }
        recordConsent(lead, in);
        timeline.add(lead, null, ActivityType.RESUBMITTED, Texts.block(in.message()));
    }

    private static void recordConsent(Lead lead, SubmitLead in) {
        lead.setConsentGiven(true);
        lead.setConsentTimestamp(Instant.now());
        lead.setConsentVersion(in.consentVersion());
        lead.setMarketingConsent(in.marketingConsent());
    }
}
