package com.xtrabbf.premium.audit;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    @Query("select a from AuditLog a where (:action is null or a.action = :action) order by a.createdAt desc, a.id")
    Page<AuditLog> search(String action, Pageable page);

    @Query("select distinct a.action from AuditLog a order by a.action")
    List<String> actions();
}
