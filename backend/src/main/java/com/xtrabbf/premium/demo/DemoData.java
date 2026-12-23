package com.xtrabbf.premium.demo;

import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.leads.LeadRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * DEMO_MODE=true loads clearly labelled sample leads and publishes the draft content so the product can be shown.
 * With demo mode off, the application refuses to start on a database that still holds demo leads: sample figures
 * can therefore never be mistaken for real results.
 */
@Slf4j
@Component
@Order(2)
@RequiredArgsConstructor
class DemoData implements ApplicationRunner {

    private final AppProperties app;
    private final LeadRepository leads;
    private final JdbcTemplate jdbc;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean present = leads.existsByDemoTrue();
        if (!app.demoMode()) {
            if (present) {
                throw new IllegalStateException("This database contains demo leads. Use a fresh database for production, "
                        + "or set DEMO_MODE=true.");
            }
            return;
        }
        if (!present) {
            jdbc.execute((java.sql.Connection c) -> {
                ScriptUtils.executeSqlScript(c, new ClassPathResource("db/demo/demo-data.sql"));
                return null;
            });
            log.warn("Demo mode: sample leads loaded, every one is named \"Prospect démo\"");
        }
    }
}
