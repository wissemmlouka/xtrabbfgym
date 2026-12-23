package com.xtrabbf.premium.leads;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class LeadDtos {

    private LeadDtos() {
    }

    // ---- public form
    public record SubmitLead(
            @NotNull(message = "Envoi invalide. Rechargez la page.") UUID submissionId,
            @NotBlank(message = "Indiquez votre nom.") @Size(min = 2, max = 120, message = "Le nom doit compter entre 2 et 120 caractères.") String fullName,
            @NotBlank(message = "Indiquez votre numéro de téléphone.") @Size(max = 40, message = "Ce numéro est trop long.") String phoneNumber,
            FitnessObjective fitnessObjective,
            MembershipDuration preferredMembershipDuration,
            @Size(max = 1000, message = "1 000 caractères au plus.") String message,
            RequestType requestType,
            @AssertTrue(message = "Cochez la case pour que l’équipe puisse vous contacter.") boolean consent,
            @NotBlank(message = "Envoi invalide. Rechargez la page.") @Size(max = 30) String consentVersion,
            boolean marketingConsent,
            @Size(max = 200) String website,
            @Valid Origin origin) {
    }

    public record Origin(
            @Size(max = 300) String utmSource,
            @Size(max = 300) String utmMedium,
            @Size(max = 300) String utmCampaign,
            @Size(max = 2000) String landingPage,
            @Size(max = 2000) String referrer,
            @Size(max = 200) String fbp,
            @Size(max = 400) String fbc) {
    }

    /** Same answer for a first request and for a repeated one: the form never reveals who is already registered. */
    public record SubmitResult(UUID submissionId, String firstName) {
    }

    // ---- CRM
    public record LeadRow(UUID id, String fullName, String phoneNumber, FitnessObjective fitnessObjective,
            MembershipDuration preferredMembershipDuration, RequestType requestType, String source, String medium,
            String campaignName, UUID assignedUserId, String assignedUserName, LeadStatus status, Instant createdAt,
            Instant lastInteractionAt, Instant nextFollowUpAt, boolean demo, boolean anonymized) {
    }

    public record StatusChange(LeadStatus previousStatus, LeadStatus newStatus, Instant changedAt) {
    }

    public record LeadView(UUID id, long version, String fullName, String phoneNumber, String email,
            FitnessObjective fitnessObjective, MembershipDuration preferredMembershipDuration, RequestType requestType,
            String message, LeadStatus status, UUID assignedUserId, String assignedUserName, UUID campaignId,
            String campaignName, String source, String medium, String landingPage, String referrer,
            Instant consentTimestamp, String consentVersion, boolean marketingConsent, boolean demo, boolean anonymized,
            Instant lastInteractionAt, Instant createdAt, Instant updatedAt, List<StatusChange> statusHistory) {

        static LeadView of(Lead l, List<LeadStatusChange> history) {
            return new LeadView(l.getId(), l.getVersion(), l.getFullName(), l.getPhoneNumber(), l.getEmail(),
                    l.getFitnessObjective(), l.getPreferredMembershipDuration(), l.getRequestType(), l.getMessage(),
                    l.getStatus(), l.getAssignedUser() == null ? null : l.getAssignedUser().getId(),
                    l.getAssignedUser() == null ? null : l.getAssignedUser().getFullName(),
                    l.getCampaign() == null ? null : l.getCampaign().getId(),
                    l.getCampaign() == null ? l.getCampaignName() : l.getCampaign().getName(), l.getSource(),
                    l.getMedium(), l.getLandingPage(), l.getReferrer(), l.getConsentTimestamp(), l.getConsentVersion(),
                    l.isMarketingConsent(), l.isDemo(), l.getAnonymizedAt() != null, l.getLastInteractionAt(),
                    l.getCreatedAt(), l.getUpdatedAt(), history.stream()
                            .map(h -> new StatusChange(h.getPreviousStatus(), h.getNewStatus(), h.getChangedAt()))
                            .toList());
        }
    }

    public record ActivityView(UUID id, ActivityType type, String description, LeadStatus previousStatus,
            LeadStatus newStatus, String userName, Instant createdAt) {

        static ActivityView of(LeadActivity a) {
            return new ActivityView(a.getId(), a.getActivityType(), a.getDescription(), a.getPreviousStatus(),
                    a.getNewStatus(), a.getUser() == null ? null : a.getUser().getFullName(), a.getCreatedAt());
        }
    }

    public record ChangeStatus(@NotNull(message = "Choisissez un statut.") LeadStatus status,
            @Size(max = 2000, message = "2 000 caractères au plus.") String note, @NotNull Long version) {
    }

    /** A null user removes the assignment. */
    public record ChangeAssignment(UUID userId) {
    }

    public record AddActivity(@NotNull(message = "Choisissez un type.") ActivityType type,
            @Size(max = 2000, message = "2 000 caractères au plus.") String description) {
    }

    public record RetentionStatus(int retentionMonths, long expiredLeads) {
    }
}
