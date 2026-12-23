package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.common.PageResponse;
import com.xtrabbf.premium.leads.LeadDtos.ActivityView;
import com.xtrabbf.premium.leads.LeadDtos.AddActivity;
import com.xtrabbf.premium.leads.LeadDtos.ChangeAssignment;
import com.xtrabbf.premium.leads.LeadDtos.ChangeStatus;
import com.xtrabbf.premium.leads.LeadDtos.LeadRow;
import com.xtrabbf.premium.leads.LeadDtos.LeadView;
import com.xtrabbf.premium.leads.LeadDtos.RetentionStatus;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/leads")
@RequiredArgsConstructor
public class LeadController {

    private final LeadService service;
    private final LeadQueries queries;
    private final LeadAccess access;
    private final LeadCsvExporter exporter;
    private final AuditService audit;

    @GetMapping
    PageResponse<LeadRow> list(LeadSearch search, @AuthenticationPrincipal CurrentUser me) {
        return queries.search(search, access.scope(me));
    }

    @GetMapping("/sources")
    List<String> sources(@AuthenticationPrincipal CurrentUser me) {
        return queries.sources(access.scope(me));
    }

    @GetMapping("/export")
    @PreAuthorize("hasAuthority('LEADS_EXPORT')")
    void export(LeadSearch search, @AuthenticationPrincipal CurrentUser me, HttpServletResponse res) throws IOException {
        audit.record("LEADS_EXPORTED", "LEAD", null, null);
        res.setContentType("text/csv; charset=UTF-8");
        res.setHeader(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"prospects-" + LocalDate.now() + ".csv\"");
        exporter.write(search, access.scope(me), res.getOutputStream());
    }

    @GetMapping("/{id}")
    LeadView get(@PathVariable UUID id, @AuthenticationPrincipal CurrentUser me) {
        return service.get(id, me);
    }

    @PatchMapping("/{id}/status")
    LeadView changeStatus(@PathVariable UUID id, @Valid @RequestBody ChangeStatus body,
            @AuthenticationPrincipal CurrentUser me) {
        return service.changeStatus(id, body, me);
    }

    @PatchMapping("/{id}/assignment")
    @PreAuthorize("hasAuthority('LEADS_ASSIGN')")
    LeadView assign(@PathVariable UUID id, @RequestBody ChangeAssignment body, @AuthenticationPrincipal CurrentUser me) {
        return service.assign(id, body.userId(), me);
    }

    @GetMapping("/{id}/activities")
    PageResponse<ActivityView> activities(@PathVariable UUID id, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size, @AuthenticationPrincipal CurrentUser me) {
        return service.activities(id, page, size, me);
    }

    @PostMapping("/{id}/activities")
    @ResponseStatus(HttpStatus.CREATED)
    ActivityView addActivity(@PathVariable UUID id, @Valid @RequestBody AddActivity body,
            @AuthenticationPrincipal CurrentUser me) {
        return service.addActivity(id, body, me);
    }

    @PostMapping("/{id}/anonymize")
    @PreAuthorize("hasAuthority('LEADS_ERASE')")
    LeadView anonymize(@PathVariable UUID id, @AuthenticationPrincipal CurrentUser me) {
        return service.anonymize(id, me);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('LEADS_ERASE')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id, @AuthenticationPrincipal CurrentUser me) {
        service.delete(id, me);
    }

    @GetMapping("/retention")
    @PreAuthorize("hasAuthority('LEADS_ERASE')")
    RetentionStatus retention() {
        return service.retention();
    }

    @PostMapping("/retention/apply")
    @PreAuthorize("hasAuthority('LEADS_ERASE')")
    Map<String, Integer> applyRetention(@AuthenticationPrincipal CurrentUser me) {
        return Map.of("anonymized", service.anonymizeExpired(me));
    }
}
