package com.xtrabbf.premium.audit;

import com.xtrabbf.premium.auth.CurrentUser;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository logs;

    /** Joins the caller's transaction: an action that rolls back leaves no trace, and vice versa. */
    @Transactional
    public void record(String action, String entityType, Object entityId, Map<String, Object> details) {
        AuditLog entry = new AuditLog();
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof CurrentUser u) {
            entry.setUserId(u.getId());
            entry.setUserName(u.getFullName());
        }
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId == null ? null : entityId.toString());
        entry.setDetails(details);
        logs.save(entry);
    }
}
