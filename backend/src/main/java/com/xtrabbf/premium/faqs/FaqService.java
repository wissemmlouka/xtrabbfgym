package com.xtrabbf.premium.faqs;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.common.content.ContentService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FaqService extends ContentService<Faq, FaqService.FaqInput, FaqService.FaqView> {

    private final FaqRepository repository;

    FaqService(FaqRepository repository, AuditService audit) {
        super(repository, audit, "FAQ");
        this.repository = repository;
    }

    public record FaqInput(
            @NotBlank(message = "Écrivez la question.") @Size(max = 200, message = "200 caractères au plus.") String question,
            @Size(max = 1500, message = "1500 caractères au plus.") String answer) {
    }

    public record FaqView(UUID id, String question, String answer, boolean published, int sortOrder,
            Instant updatedAt) {
    }

    @Transactional(readOnly = true)
    public List<FaqView> published() {
        return repository.findByPublishedTrueOrderBySortOrderAscCreatedAtAsc().stream().map(this::toView).toList();
    }

    @Override
    protected Faq newEntity() {
        return new Faq();
    }

    @Override
    protected void apply(Faq e, FaqInput in) {
        e.setQuestion(Texts.line(in.question()));
        e.setAnswer(Texts.block(in.answer()));
    }

    @Override
    protected FaqView toView(Faq e) {
        return new FaqView(e.getId(), e.getQuestion(), e.getAnswer(), e.isPublished(), e.getSortOrder(),
                e.getUpdatedAt());
    }

    @Override
    protected Map<String, String> missingForPublication(Faq e) {
        Map<String, String> missing = new HashMap<>();
        require(missing, "answer", e.getAnswer(), "Écrivez la réponse avant de publier.");
        return missing;
    }
}
