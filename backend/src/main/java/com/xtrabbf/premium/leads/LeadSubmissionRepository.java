package com.xtrabbf.premium.leads;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LeadSubmissionRepository extends JpaRepository<LeadSubmission, UUID> {
}
