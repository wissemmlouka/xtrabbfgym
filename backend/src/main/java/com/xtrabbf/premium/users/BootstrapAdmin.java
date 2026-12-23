package com.xtrabbf.premium.users;

import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.AppProperties;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/** Creates the first administrator from the environment, once, on an empty users table. */
@Slf4j
@Component
@Order(1)
@RequiredArgsConstructor
public class BootstrapAdmin implements ApplicationRunner {

    private final AppProperties app;
    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.count() > 0) {
            return;
        }
        AppProperties.BootstrapAdmin admin = app.bootstrapAdmin();
        if (admin == null || !StringUtils.hasText(admin.email()) || !StringUtils.hasText(admin.password())) {
            log.warn("No user exists yet. Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD, then restart.");
            return;
        }
        String email = admin.email().strip().toLowerCase(Locale.ROOT);
        try {
            PasswordPolicy.check("password", admin.password(), email);
        } catch (ApiException e) {
            throw new IllegalStateException("BOOTSTRAP_ADMIN_PASSWORD is refused: " + e.getFieldErrors().get("password"));
        }
        User u = new User();
        u.setEmail(email);
        u.setFullName(StringUtils.hasText(admin.name()) ? admin.name() : "Administrateur");
        u.setPasswordHash(encoder.encode(admin.password()));
        // In demo mode the credentials are throwaway: skip the forced change so the demo opens directly.
        u.setMustChangePassword(!app.demoMode());
        u.setRoles(Set.of(roles.findById(RoleCode.ADMIN).orElseThrow()));
        users.save(u);
        log.info("First administrator account created");
    }
}
