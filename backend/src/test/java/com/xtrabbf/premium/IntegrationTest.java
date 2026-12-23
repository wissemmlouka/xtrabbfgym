package com.xtrabbf.premium;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xtrabbf.premium.auth.CurrentUserService;
import com.xtrabbf.premium.users.RoleCode;
import com.xtrabbf.premium.users.RoleRepository;
import com.xtrabbf.premium.users.User;
import com.xtrabbf.premium.users.UserRepository;
import jakarta.servlet.http.Cookie;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.containers.PostgreSQLContainer;

/** Runs against a real PostgreSQL migrated by Flyway. The container is shared by the whole test run. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTest {

    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17-alpine");

    static {
        POSTGRES.start();
    }

    protected static final String PASSWORD = "Longue-phrase-secrete-42";
    /** Hashed once with a low cost: the tests create four accounts each. */
    private static final String PASSWORD_HASH = new BCryptPasswordEncoder(4).encode(PASSWORD);

    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper json;
    @Autowired protected JdbcTemplate db;
    @Autowired protected UserRepository users;
    @Autowired private RoleRepository roles;
        @Autowired private CurrentUserService currentUsers;

    protected User admin;
    protected User manager;
    protected User agent;
    protected User otherAgent;

    @BeforeEach
    void reset() {
        db.execute("truncate leads, campaigns, audit_logs, outbox_messages, spring_session cascade");
        // Not truncated: "cascade" would also empty the tables that remember who verified or uploaded something.
        db.update("delete from users");
        db.update("update activities set published = false");
        db.update("update site_settings set verified_at = null");
        admin = createUser("admin@example.test", RoleCode.ADMIN);
        manager = createUser("manager@example.test", RoleCode.MANAGER);
        agent = createUser("agent@example.test", RoleCode.SALES_AGENT);
        otherAgent = createUser("autre@example.test", RoleCode.SALES_AGENT);
    }

    protected User createUser(String email, RoleCode role) {
        User u = new User();
        u.setEmail(email);
        u.setFullName(email.split("@")[0]);
        u.setPasswordHash(PASSWORD_HASH);
        u.setMustChangePassword(false);
        u.setRoles(Set.of(roles.findById(role).orElseThrow()));
        return users.save(u);
    }

    /**
     * The cookie and header a browser would send. Spring's own csrf() helper is avoided on purpose: it replaces the
     * token handling of the shared application context and would break the tests of the real login.
     */
    protected static RequestPostProcessor csrfPair() {
        return r -> {
            r.setCookies(new Cookie("XSRF-TOKEN", "test-token"));
            r.addHeader("X-XSRF-TOKEN", "test-token");
            return r;
        };
    }

    protected ResultActions call(HttpMethod method, String url, Object body, User as) throws Exception {
        MockHttpServletRequestBuilder r = MockMvcRequestBuilders.request(method, url);
        if (as != null) {
            r.with(user(currentUsers.loadUserByUsername(as.getEmail()))).with(csrfPair());
        }
        if (body != null) {
            r.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        }
        return mvc.perform(r);
    }

    protected JsonNode read(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8));
    }

    protected Map<String, Object> form(String name, String phone) {
        Map<String, Object> m = new HashMap<>();
        m.put("submissionId", UUID.randomUUID());
        m.put("fullName", name);
        m.put("phoneNumber", phone);
        m.put("consent", true);
        m.put("consentVersion", "2026-12");
        return m;
    }

    protected ResultActions submit(Map<String, Object> form) throws Exception {
        return call(HttpMethod.POST, "/api/public/leads", form, null);
    }

    /** Submits the public form and returns the id of the stored lead. */
    protected UUID newLead(String name, String phone) throws Exception {
        submit(form(name, phone));
        return db.queryForObject("select id from leads where full_name = ?", UUID.class, name);
    }

    protected void assignTo(UUID lead, User u) {
        db.update("update leads set assigned_user_id = ? where id = ?", u.getId(), lead);
    }

    protected long version(UUID lead) {
        return db.queryForObject("select version from leads where id = ?", Long.class, lead);
    }

    protected int count(String sql, Object... args) {
        return db.queryForObject("select count(*) from " + sql, Integer.class, args);
    }
}
