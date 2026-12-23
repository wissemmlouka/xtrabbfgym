package com.xtrabbf.premium.leads;

import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.common.RateLimiter;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.leads.LeadDtos.SubmitLead;
import com.xtrabbf.premium.leads.LeadDtos.SubmitResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/api/public/leads")
public class PublicLeadController {

    private final LeadIntakeService intake;
    private final RateLimiter perMinute;
    private final RateLimiter perDay;

    PublicLeadController(LeadIntakeService intake, AppProperties app) {
        this.intake = intake;
        this.perMinute = new RateLimiter(app.leadRateLimit().perMinute(), Duration.ofMinutes(1));
        this.perDay = new RateLimiter(app.leadRateLimit().perDay(), Duration.ofDays(1));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    SubmitResult submit(@Valid @RequestBody SubmitLead body, HttpServletRequest req) {
        String ip = req.getRemoteAddr();
        if (!perMinute.tryAcquire(ip) || !perDay.tryAcquire(ip)) {
            throw ApiException.tooManyRequests("Trop de demandes envoyées. Réessayez dans quelques minutes.");
        }
        if (Texts.line(body.website()) != null) {
            // Honeypot. Say so rather than fake a success: a browser extension may have filled it for a real person.
            log.info("Form rejected by the honeypot");
            throw ApiException.badRequest("REJECTED", "Votre demande n’a pas pu être envoyée. Écrivez-nous ou appelez le club.");
        }
        return intake.submit(body);
    }
}
