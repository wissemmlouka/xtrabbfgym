package com.xtrabbf.premium.memberships;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.common.content.ContentService;
import com.xtrabbf.premium.leads.MembershipDuration;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MembershipPlanService extends ContentService<MembershipPlan, MembershipPlanService.MembershipPlanInput, MembershipPlanService.MembershipPlanView> {

    private final MembershipPlanRepository repository;

    MembershipPlanService(MembershipPlanRepository repository, AuditService audit) {
        super(repository, audit, "MEMBERSHIP_PLAN");
        this.repository = repository;
    }

    public record MembershipPlanInput(
            @NotBlank(message = "Donnez un nom à la formule.") @Size(max = 80, message = "80 caractères au plus.") String name,
            @NotNull(message = "Choisissez une durée.") MembershipDuration duration,
            @Positive(message = "Le prix doit être supérieur à zéro.") @Digits(integer = 7, fraction = 3, message = "Prix invalide.") BigDecimal price,
            @Size(max = 12, message = "12 avantages au plus.") List<@Size(max = 200, message = "200 caractères au plus.") String> benefits,
            @Size(max = 600, message = "600 caractères au plus.") String conditions,
            boolean recommended,
            @Size(max = 60, message = "60 caractères au plus.") String ctaLabel) {
    }

    public record MembershipPlanView(UUID id, String name, MembershipDuration duration, BigDecimal price,
            List<String> benefits, String conditions, boolean recommended, String ctaLabel, boolean published,
            int sortOrder, Instant updatedAt) {
    }

    @Transactional(readOnly = true)
    public List<MembershipPlanView> published() {
        return repository.findByPublishedTrueOrderBySortOrderAscCreatedAtAsc().stream().map(this::toView).toList();
    }

    @Override
    protected MembershipPlan newEntity() {
        return new MembershipPlan();
    }

    @Override
    protected void apply(MembershipPlan e, MembershipPlanInput in) {
        e.setName(Texts.line(in.name()));
        e.setDuration(in.duration());
        e.setPrice(in.price());
        e.setBenefits(Texts.lines(in.benefits()));
        e.setConditions(Texts.block(in.conditions()));
        e.setRecommended(in.recommended());
        e.setCtaLabel(Texts.line(in.ctaLabel()));
    }

    @Override
    protected MembershipPlanView toView(MembershipPlan e) {
        return new MembershipPlanView(e.getId(), e.getName(), e.getDuration(), e.getPrice(),
                Texts.list(e.getBenefits()), e.getConditions(), e.isRecommended(), e.getCtaLabel(), e.isPublished(),
                e.getSortOrder(), e.getUpdatedAt());
    }

    @Override
    protected Map<String, String> missingForPublication(MembershipPlan e) {
        Map<String, String> missing = new HashMap<>();
        require(missing, "price", e.getPrice(), "Indiquez le prix avant de publier.");
        return missing;
    }

    @Override
    protected Map<String, Object> auditSnapshot(MembershipPlan e) {
        return e.getPrice() == null ? Map.of() : Map.of("price", e.getPrice());
    }

    @Override
    protected void afterUpdate(MembershipPlan e, Map<String, Object> before) {
        BigDecimal old = (BigDecimal) before.get("price");
        BigDecimal now = e.getPrice();
        boolean same = old == null ? now == null : now != null && old.compareTo(now) == 0;
        if (!same) {
            Map<String, Object> details = new HashMap<>();
            details.put("name", e.getName());
            details.put("from", old);
            details.put("to", now);
            auditChange("MEMBERSHIP_PRICE_CHANGED", e.getId(), details);
        }
    }
}
