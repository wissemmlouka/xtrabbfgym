package com.xtrabbf.premium.audit;

import com.xtrabbf.premium.common.PageResponse;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/audit")
@PreAuthorize("hasAuthority('AUDIT_VIEW')")
@RequiredArgsConstructor
public class AuditController {

    private final AuditLogRepository logs;

    record AuditView(UUID id, String userName, String action, String entityType, String entityId,
            Map<String, Object> details, Instant createdAt) {
    }

    @GetMapping
    PageResponse<AuditView> list(@RequestParam(required = false) String action,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
        PageRequest request = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100));
        Page<AuditLog> p = logs.search(action == null || action.isBlank() ? null : action, request);
        return new PageResponse<>(p.map(a -> new AuditView(a.getId(), a.getUserName(), a.getAction(), a.getEntityType(),
                a.getEntityId(), a.getDetails(), a.getCreatedAt())).getContent(), p.getNumber(), p.getSize(),
                p.getTotalElements());
    }

    @GetMapping("/actions")
    List<String> actions() {
        return logs.actions();
    }
}
