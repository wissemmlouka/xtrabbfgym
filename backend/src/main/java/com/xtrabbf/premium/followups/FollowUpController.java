package com.xtrabbf.premium.followups;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.common.PageResponse;
import com.xtrabbf.premium.followups.FollowUpDtos.CreateFollowUp;
import com.xtrabbf.premium.followups.FollowUpDtos.FollowUpCounts;
import com.xtrabbf.premium.followups.FollowUpDtos.FollowUpView;
import com.xtrabbf.premium.followups.FollowUpDtos.UpdateFollowUp;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
@RequestMapping("/api/admin/follow-ups")
@RequiredArgsConstructor
public class FollowUpController {

    private final FollowUpService service;

    @GetMapping
    PageResponse<FollowUpView> list(@RequestParam(defaultValue = "OVERDUE") FollowUpBucket bucket,
            @RequestParam(required = false) UUID assignedUserId, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size, @AuthenticationPrincipal CurrentUser me) {
        return service.list(bucket, assignedUserId, page, size, me);
    }

    @GetMapping("/counts")
    FollowUpCounts counts(@AuthenticationPrincipal CurrentUser me) {
        return service.counts(me);
    }

    @GetMapping("/by-lead/{leadId}")
    List<FollowUpView> forLead(@PathVariable UUID leadId, @AuthenticationPrincipal CurrentUser me) {
        return service.forLead(leadId, me);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    FollowUpView create(@Valid @RequestBody CreateFollowUp body, @AuthenticationPrincipal CurrentUser me) {
        return service.create(body, me);
    }

    @PatchMapping("/{id}")
    FollowUpView update(@PathVariable UUID id, @Valid @RequestBody UpdateFollowUp body,
            @AuthenticationPrincipal CurrentUser me) {
        return service.update(id, body, me);
    }
}
