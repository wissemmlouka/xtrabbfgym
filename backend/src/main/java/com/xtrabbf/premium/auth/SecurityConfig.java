package com.xtrabbf.premium.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xtrabbf.premium.common.ApiExceptionHandler;
import com.xtrabbf.premium.common.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.security.web.csrf.XorCsrfTokenRequestAttributeHandler;
import org.springframework.util.StringUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Cookie session for employees, protected by a CSRF token that Angular sends back in X-XSRF-TOKEN.
 * Everything outside /api/public and the health probe is closed unless listed here.
 */
@Configuration
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final ObjectMapper json;
    private final AppProperties app;

    @Bean
    SecurityFilterChain api(HttpSecurity http, SecurityContextRepository contexts, CsrfTokenRepository csrfTokens)
            throws Exception {
        return http
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/api/public/**", "/actuator/health/**").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers("/api/admin/auth/login", "/api/admin/auth/session").permitAll()
                        .requestMatchers("/api/admin/**").authenticated()
                        .requestMatchers("/error").permitAll()
                        .anyRequest().denyAll())
                .csrf(c -> c
                        .ignoringRequestMatchers("/api/public/**")
                        .csrfTokenRepository(csrfTokens)
                        .csrfTokenRequestHandler(new SpaCsrfHandler()))
                .cors(Customizer.withDefaults())
                .securityContext(s -> s.securityContextRepository(contexts))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> write(res, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                                "Votre session a expiré. Reconnectez-vous."))
                        .accessDeniedHandler((req, res, ex) -> write(res, HttpStatus.FORBIDDEN, "FORBIDDEN",
                                "Vous n’avez pas accès à cette action.")))
                .addFilterAfter(new PasswordChangeFilter(), AuthorizationFilter.class)
                .build();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        CookieCsrfTokenRepository repo = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repo.setCookieCustomizer(c -> c.secure(app.cookieSecure()).sameSite("Strict").path("/"));
        return repo;
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration c) throws Exception {
        return c.getAuthenticationManager();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration c = new CorsConfiguration();
        // The site's own origin is always listed: behind a proxy, the API may not recognise it as its own host.
        List<String> origins = new ArrayList<>(List.of(app.siteUrl().replaceAll("^(https?://[^/]+).*$", "$1")));
        if (app.allowedOrigins() != null) {
            app.allowedOrigins().stream().filter(StringUtils::hasText).forEach(origins::add);
        }
        c.setAllowedOrigins(origins);
        c.setAllowedMethods(List.of("GET", "POST"));
        c.setAllowedHeaders(List.of("Content-Type"));
        c.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        // Admin endpoints are same-origin only: they never receive CORS headers.
        source.registerCorsConfiguration("/api/public/**", c);
        return source;
    }

    private void write(HttpServletResponse res, HttpStatus status, String code, String message) throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        res.setCharacterEncoding("UTF-8");
        json.writeValue(res.getWriter(), ApiExceptionHandler.problem(status, code, message, Map.of()));
    }

    /** A temporary password only gives access to the endpoint that replaces it. */
    private final class PasswordChangeFilter extends OncePerRequestFilter {

        @Override
        protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                throws ServletException, IOException {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String path = req.getRequestURI();
            if (auth != null && auth.getPrincipal() instanceof CurrentUser u && u.isMustChangePassword()
                    && path.startsWith("/api/admin/") && !path.startsWith("/api/admin/auth/")) {
                write(res, HttpStatus.FORBIDDEN, "PASSWORD_CHANGE_REQUIRED", "Choisissez d’abord un nouveau mot de passe.");
                return;
            }
            chain.doFilter(req, res);
        }
    }

    /** Header tokens are compared raw (cookie value), and the token is always rendered so the cookie is set. */
    private static final class SpaCsrfHandler implements CsrfTokenRequestHandler {

        private final CsrfTokenRequestHandler plain = new CsrfTokenRequestAttributeHandler();
        private final CsrfTokenRequestHandler xor = new XorCsrfTokenRequestAttributeHandler();

        @Override
        public void handle(HttpServletRequest req, HttpServletResponse res, Supplier<CsrfToken> token) {
            xor.handle(req, res, token);
            if (req.getRequestURI().startsWith("/api/admin/")) {
                token.get().getToken();
            }
        }

        @Override
        public String resolveCsrfTokenValue(HttpServletRequest req, CsrfToken token) {
            return StringUtils.hasText(req.getHeader(token.getHeaderName()))
                    ? plain.resolveCsrfTokenValue(req, token)
                    : xor.resolveCsrfTokenValue(req, token);
        }
    }
}
