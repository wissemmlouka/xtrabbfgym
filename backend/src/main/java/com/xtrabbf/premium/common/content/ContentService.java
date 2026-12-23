package com.xtrabbf.premium.common.content;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.common.ApiException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;

/**
 * Create, edit, publish, order and delete one kind of content.
 *
 * @param <E> entity
 * @param <I> input sent by the dashboard
 * @param <V> view returned to the dashboard
 */
@Transactional
public abstract class ContentService<E extends ContentEntity, I, V> {

    private final ContentRepository<E> repository;
    private final AuditService audit;
    private final String type;

    protected ContentService(ContentRepository<E> repository, AuditService audit, String type) {
        this.repository = repository;
        this.audit = audit;
        this.type = type;
    }

    protected abstract E newEntity();

    protected abstract void apply(E entity, I input);

    protected abstract V toView(E entity);

    /** Field → message for everything still missing before the item may appear on the site. */
    protected abstract Map<String, String> missingForPublication(E entity);

    /** Hook for changes that need their own audit entry. */
    protected void afterUpdate(E entity, Map<String, Object> before) {
    }

    protected Map<String, Object> auditSnapshot(E entity) {
        return Map.of();
    }

    @Transactional(readOnly = true)
    public List<V> list() {
        return repository.findAllByOrderBySortOrderAscCreatedAtAsc().stream().map(this::toView).toList();
    }

    @Transactional(readOnly = true)
    public V get(UUID id) {
        return toView(find(id));
    }

    public V create(I input) {
        E e = newEntity();
        apply(e, input);
        e.setSortOrder(repository.findAll().stream().mapToInt(ContentEntity::getSortOrder).max().orElse(0) + 10);
        repository.saveAndFlush(e);
        return toView(e);
    }

    public V update(UUID id, I input) {
        E e = find(id);
        Map<String, Object> before = new HashMap<>(auditSnapshot(e));
        apply(e, input);
        if (e.isPublished()) {
            requireComplete(e);
        }
        repository.flush();
        afterUpdate(e, before);
        return toView(e);
    }

    public V publish(UUID id, boolean published) {
        E e = find(id);
        if (e.isPublished() != published) {
            if (published) {
                requireComplete(e);
            }
            e.setPublished(published);
            repository.flush();
            audit.record(published ? "CONTENT_PUBLISHED" : "CONTENT_UNPUBLISHED", type, id, null);
        }
        return toView(e);
    }

    public List<V> reorder(List<UUID> ids) {
        List<E> all = repository.findAllByOrderBySortOrderAscCreatedAtAsc();
        if (ids.size() != all.size() || !all.stream().map(ContentEntity::getId).allMatch(ids::contains)) {
            throw ApiException.conflict("La liste a changé entre-temps. Rechargez la page.");
        }
        all.forEach(e -> e.setSortOrder((ids.indexOf(e.getId()) + 1) * 10));
        repository.flush();
        return list();
    }

    public void delete(UUID id) {
        repository.delete(find(id));
        audit.record("CONTENT_DELETED", type, id, null);
    }

    protected E find(UUID id) {
        return repository.findById(id).orElseThrow(() -> ApiException.notFound("Cet élément n’existe plus."));
    }

    protected void auditChange(String action, UUID id, Map<String, Object> details) {
        audit.record(action, type, id, details);
    }

    protected static void require(Map<String, String> missing, String field, Object value, String message) {
        if (Objects.isNull(value)) {
            missing.put(field, message);
        }
    }

    private void requireComplete(E e) {
        Map<String, String> missing = missingForPublication(e);
        if (!missing.isEmpty()) {
            throw ApiException.invalid(missing);
        }
    }
}
