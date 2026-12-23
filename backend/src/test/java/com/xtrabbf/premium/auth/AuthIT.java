package com.xtrabbf.premium.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.xtrabbf.premium.IntegrationTest;
import com.xtrabbf.premium.users.RoleCode;
import jakarta.servlet.http.Cookie;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Drives the real cookie session and CSRF token, the way the dashboard does. */
class AuthIT extends IntegrationTest {

    private static int nextIp = 1;
    private final Map<String, Cookie> jar = new HashMap<>();
    private String ip;

    @BeforeEach
    void freshClient() {
        jar.clear();
        ip = "10.0.0." + nextIp++;
    }

    private ResultActions browser(MockHttpServletRequestBuilder r, Object body) throws Exception {
        if (!jar.isEmpty()) {
            r.cookie(jar.values().toArray(Cookie[]::new));
        }
        if (jar.containsKey("XSRF-TOKEN")) {
            r.header("X-XSRF-TOKEN", jar.get("XSRF-TOKEN").getValue());
        }
        if (body != null) {
            r.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        }
        ResultActions result = mvc.perform(r.with(q -> {
            q.setRemoteAddr(ip);
            return q;
        }));
        for (Cookie c : result.andReturn().getResponse().getCookies()) {
            if (c.getMaxAge() == 0) {
                jar.remove(c.getName());
            } else {
                jar.put(c.getName(), c);
            }
        }
        return result;
    }

    private ResultActions login(String email, String password) throws Exception {
        browser(get("/api/admin/auth/session"), null);
        return browser(post("/api/admin/auth/login"), Map.of("email", email, "password", password));
    }

    @Test
    void logsInKeepsTheSessionAndLogsOut() throws Exception {
        browser(get("/api/admin/auth/session"), null).andExpect(jsonPath("$.user", nullValue()));
        login("ADMIN@example.test", PASSWORD).andExpect(status().isOk()).andExpect(jsonPath("$.user.email", is("admin@example.test")));
        assertThat(jar.get("XBBF_SESSION").isHttpOnly()).isTrue();
        assertThat(jar.get("XBBF_SESSION").getAttribute("SameSite")).isEqualToIgnoringCase("strict");
        browser(get("/api/admin/leads"), null).andExpect(status().isOk());

        Cookie session = jar.get("XBBF_SESSION");
        browser(post("/api/admin/auth/logout"), null).andExpect(status().isNoContent());
        jar.put("XBBF_SESSION", session);
        browser(get("/api/admin/leads"), null).andExpect(status().isUnauthorized());
    }

    @Test
    void refusesBadCredentialsWithTheSameAnswerForUnknownAccounts() throws Exception {
        String known = login("admin@example.test", "wrong").andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        String unknown = login("nobody@example.test", "wrong").andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        assertThat(known).isEqualTo(unknown);
    }

    @Test
    void refusesDisabledAccounts() throws Exception {
        db.update("update users set enabled = false where id = ?", agent.getId());
        login("agent@example.test", PASSWORD).andExpect(status().isUnauthorized());
    }

    @Test
    void blocksRepeatedFailures() throws Exception {
        for (int i = 0; i < 6; i++) {
            login("admin@example.test", "wrong").andExpect(status().isUnauthorized());
        }
        login("admin@example.test", PASSWORD).andExpect(status().isTooManyRequests());
    }

    @Test
    void refusesWritesWithoutTheCsrfToken() throws Exception {
        login("admin@example.test", PASSWORD);
        mvc.perform(post("/api/admin/campaigns").cookie(jar.get("XBBF_SESSION")).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isForbidden());
    }

    @Test
    void aTemporaryPasswordOnlyAllowsChangingIt() throws Exception {
        db.update("update users set must_change_password = true where id = ?", manager.getId());
        login("manager@example.test", PASSWORD).andExpect(jsonPath("$.user.mustChangePassword", is(true)));
        browser(get("/api/admin/leads"), null).andExpect(status().isForbidden()).andExpect(jsonPath("$.code", is("PASSWORD_CHANGE_REQUIRED")));
        browser(post("/api/admin/auth/password"), Map.of("currentPassword", PASSWORD, "newPassword", "court"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.newPassword").exists());
        browser(post("/api/admin/auth/password"), Map.of("currentPassword", PASSWORD, "newPassword", "Une-autre-phrase-longue-7"))
                .andExpect(status().isOk());
        browser(get("/api/admin/leads"), null).andExpect(status().isOk());
    }

    @Test
    void losingARoleEndsTheOpenSession() throws Exception {
        login("agent@example.test", PASSWORD);
        browser(get("/api/admin/leads"), null).andExpect(status().isOk());
        call(PUT, "/api/admin/users/" + agent.getId(),
                Map.of("fullName", "Agent", "enabled", false, "roles", List.of(RoleCode.SALES_AGENT)), admin).andExpect(status().isOk());
        browser(get("/api/admin/leads"), null).andExpect(status().isUnauthorized());
        assertThat(count("audit_logs where action = 'USER_PERMISSIONS_CHANGED'")).isOne();
    }

    @Test
    void anAdministratorCannotLockEveryoneOut() throws Exception {
        call(PUT, "/api/admin/users/" + admin.getId(),
                Map.of("fullName", "Admin", "enabled", true, "roles", List.of(RoleCode.MANAGER)), admin).andExpect(status().isConflict());
    }

    @Test
    void createdUsersStartWithATemporaryPassword() throws Exception {
        call(POST, "/api/admin/users", Map.of("email", "Nouveau@Example.test", "fullName", "Nouveau",
                "temporaryPassword", "Provisoire-et-long-1", "roles", List.of("SALES_AGENT")), admin)
                .andExpect(status().isCreated()).andExpect(jsonPath("$.mustChangePassword", is(true)))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        call(POST, "/api/admin/users", Map.of("email", "nouveau@example.test", "fullName", "Doublon",
                "temporaryPassword", "Provisoire-et-long-1", "roles", List.of("SALES_AGENT")), admin)
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.email").exists());
    }
}
