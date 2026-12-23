package com.xtrabbf.premium.dashboard;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.auth.Permission;
import com.xtrabbf.premium.dashboard.DashboardService.Bucket;
import com.xtrabbf.premium.dashboard.DashboardService.Dashboard;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService service;

    /** Without the right to see the team's results, the figures cover the user's own leads. */
    @GetMapping
    Dashboard get(@RequestParam(required = false) LocalDate from, @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) Bucket bucket, @AuthenticationPrincipal CurrentUser me) {
        return service.get(from, to, bucket, me.can(Permission.REPORTS_VIEW) ? null : me.getId());
    }
}
