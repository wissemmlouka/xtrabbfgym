package com.xtrabbf.premium.followups;

import com.xtrabbf.premium.leads.LeadStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class FollowUpDtos {

    private FollowUpDtos() {
    }

    public record FollowUpView(UUID id, UUID leadId, String leadName, String leadPhone, LeadStatus leadStatus,
            UUID assignedUserId, String assignedUserName, Instant scheduledAt, FollowUpStatus status, String note,
            Instant completedAt, Instant createdAt) {

        static FollowUpView of(FollowUp f) {
            return new FollowUpView(f.getId(), f.getLead().getId(), f.getLead().getFullName(),
                    f.getLead().getPhoneNumber(), f.getLead().getStatus(),
                    f.getAssignedUser() == null ? null : f.getAssignedUser().getId(),
                    f.getAssignedUser() == null ? null : f.getAssignedUser().getFullName(), f.getScheduledAt(),
                    f.getStatus(), f.getNote(), f.getCompletedAt(), f.getCreatedAt());
        }
    }

    public record CreateFollowUp(@NotNull UUID leadId,
            @NotNull(message = "Choisissez une date et une heure.") Instant scheduledAt, UUID assignedUserId,
            @Size(max = 1000, message = "1 000 caractères au plus.") String note) {
    }

    /** Absent fields stay unchanged. */
    public record UpdateFollowUp(Instant scheduledAt, UUID assignedUserId, FollowUpStatus status,
            @Size(max = 1000, message = "1 000 caractères au plus.") String note) {
    }

    public record FollowUpCounts(long overdue, long today, long upcoming) {
    }
}
