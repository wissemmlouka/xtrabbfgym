package com.xtrabbf.premium.common.content;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;

/** The same seven operations for every kind of content; subclasses only give the path. */
@PreAuthorize("hasAuthority('CONTENT_MANAGE')")
@RequiredArgsConstructor
public abstract class ContentController<I, V> {

    private final ContentService<?, I, V> service;

    public record Publication(boolean published) {
    }

    public record Order(@NotNull List<@NotNull UUID> ids) {
    }

    @GetMapping
    public List<V> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public V get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public V create(@Valid @RequestBody I body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    public V update(@PathVariable UUID id, @Valid @RequestBody I body) {
        return service.update(id, body);
    }

    @PutMapping("/{id}/publication")
    public V publish(@PathVariable UUID id, @RequestBody Publication body) {
        return service.publish(id, body.published());
    }

    @PutMapping("/order")
    public List<V> reorder(@Valid @RequestBody Order body) {
        return service.reorder(body.ids());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        service.delete(id);
    }
}
