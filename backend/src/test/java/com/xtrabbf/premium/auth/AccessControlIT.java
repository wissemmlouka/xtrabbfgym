package com.xtrabbf.premium.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.is;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.xtrabbf.premium.IntegrationTest;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

class AccessControlIT extends IntegrationTest {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    /** Covers endpoints added later too: the list comes from the application itself. */
    @Test
    void everyAdminEndpointRejectsAnonymousVisitors() throws Exception {
        Set<String> open = Set.of("/api/admin/auth/login", "/api/admin/auth/session");
        int checked = 0;
        for (var info : mappings.getHandlerMethods().keySet()) {
            for (String pattern : info.getPatternValues()) {
                if (!pattern.startsWith("/api/admin/") || open.contains(pattern)) {
                    continue;
                }
                String url = pattern.replaceAll("\\{[^}]+}", "00000000-0000-4000-8000-000000000000");
                for (RequestMethod m : info.getMethodsCondition().getMethods()) {
                    int status = mvc.perform(MockMvcRequestBuilders.request(HttpMethod.valueOf(m.name()), url)
                            .with(csrfPair())).andReturn().getResponse().getStatus();
                    assertThat(status).as(m + " " + url).isEqualTo(401);
                    checked++;
                }
            }
        }
        assertThat(checked).isGreaterThan(60);
    }

    @ParameterizedTest
    @CsvSource({"/api/admin/users,200,403,403", "/api/admin/audit,200,403,403", "/api/admin/settings,200,200,403",
            "/api/admin/content/activities,200,200,403", "/api/admin/campaigns,200,200,403",
            "/api/admin/users/assignable,200,200,403", "/api/admin/leads/retention,200,403,403",
            "/api/admin/dashboard,200,200,200", "/api/admin/leads,200,200,200", "/api/admin/follow-ups,200,200,200"})
    void eachRoleReachesItsOwnArea(String url, int forAdmin, int forManager, int forAgent) throws Exception {
        call(GET, url, null, admin).andExpect(status().is(forAdmin));
        call(GET, url, null, manager).andExpect(status().is(forManager));
        call(GET, url, null, agent).andExpect(status().is(forAgent));
    }

    @Test
    void managerRightsAreConfigurableButNeverIncludeUserManagement() throws Exception {
        Set<String> original = Set.of("LEADS_READ_ALL", "LEADS_ASSIGN", "LEADS_EXPORT", "REPORTS_VIEW", "CONTENT_MANAGE",
                "SETTINGS_MANAGE", "CAMPAIGNS_MANAGE");
        newLead("Amel", "20 123 456");
        call(GET, "/api/admin/dashboard", null, manager).andExpect(jsonPath("$.total", is(1)));
        call(PUT, "/api/admin/users/roles/manager", Map.of("permissions", Set.of("USERS_MANAGE")), admin).andExpect(status().isBadRequest());
        call(PUT, "/api/admin/users/roles/manager", Map.of("permissions", Set.of("LEADS_READ_ALL")), admin).andExpect(status().isNoContent());
        try {
            call(GET, "/api/admin/settings", null, manager).andExpect(status().isForbidden());
            call(GET, "/api/admin/dashboard", null, manager).andExpect(jsonPath("$.total", is(0)));
        } finally {
            call(PUT, "/api/admin/users/roles/manager", Map.of("permissions", original), admin).andExpect(status().isNoContent());
        }
        call(GET, "/api/admin/settings", null, manager).andExpect(status().isOk());
    }
}
