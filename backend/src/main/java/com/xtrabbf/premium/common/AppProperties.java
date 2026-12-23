package com.xtrabbf.premium.common;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.nio.file.Path;
import java.time.ZoneId;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("app")
public record AppProperties(
        @NotNull ZoneId timezone,
        @NotNull String adminUrl,
        @NotNull String siteUrl,
        List<String> allowedOrigins,
        @NotNull Path mediaDir,
        boolean demoMode,
        boolean cookieSecure,
        String mailFrom,
        @Valid BootstrapAdmin bootstrapAdmin,
        @NotNull @Valid LeadRateLimit leadRateLimit,
        @NotNull Meta meta) {

    public record BootstrapAdmin(String email, String password, String name) {
    }

    public record LeadRateLimit(@Min(1) int perMinute, @Min(1) int perDay) {
    }

    public record Meta(String capiToken, String graphVersion, String testEventCode) {
    }
}
