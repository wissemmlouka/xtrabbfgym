package com.xtrabbf.premium.auth;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.RateLimiter;
import com.xtrabbf.premium.users.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final String BAD_LOGIN = "Adresse e-mail ou mot de passe incorrect.";

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository contexts;
    private final CsrfTokenRepository csrfTokens;
    private final UserService users;
    private final CurrentUserService currentUsers;
    private final SessionRegistry sessions;
    private final AuditService audit;

    private final RateLimiter failuresByAccount = new RateLimiter(6, Duration.ofMinutes(15));
    private final RateLimiter failuresByIp = new RateLimiter(30, Duration.ofMinutes(15));

    record LoginRequest(@NotBlank(message = "Indiquez votre e-mail.") @Size(max = 190) String email,
            @NotBlank(message = "Indiquez votre mot de passe.") @Size(max = 200) String password) {
    }

    record PasswordRequest(@NotBlank(message = "Indiquez votre mot de passe actuel.") String currentPassword,
            @NotBlank(message = "Choisissez un nouveau mot de passe.") String newPassword) {
    }

    record SessionUser(UUID id, String email, String fullName, boolean mustChangePassword, Set<String> roles,
            Set<String> permissions) {

        static SessionUser of(CurrentUser u) {
            return new SessionUser(u.getId(), u.getEmail(), u.getFullName(), u.isMustChangePassword(), u.getRoles(),
                    u.getPermissions());
        }
    }

    record SessionResponse(SessionUser user) {
    }

    /** Open to everyone so the dashboard can restore its state and receive the CSRF cookie. */
    @GetMapping("/session")
    SessionResponse session(@AuthenticationPrincipal CurrentUser user) {
        return new SessionResponse(user == null ? null : SessionUser.of(user));
    }

    @PostMapping("/login")
    SessionResponse login(@Valid @RequestBody LoginRequest body, HttpServletRequest req, HttpServletResponse res) {
        String account = body.email().strip().toLowerCase(Locale.ROOT);
        String ip = req.getRemoteAddr();
        if (failuresByAccount.isExhausted(account + "|" + ip) || failuresByIp.isExhausted(ip)) {
            throw ApiException.tooManyRequests("Trop de tentatives. Réessayez dans 15 minutes.");
        }
        Authentication auth;
        try {
            auth = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(account, body.password()));
        } catch (AuthenticationException e) {
            failuresByAccount.tryAcquire(account + "|" + ip);
            failuresByIp.tryAcquire(ip);
            throw ApiException.unauthorized(BAD_LOGIN);
        }
        failuresByAccount.reset(account + "|" + ip);
        CurrentUser user = (CurrentUser) auth.getPrincipal();
        HttpSession old = req.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        open(auth, req, res);
        csrfTokens.saveToken(csrfTokens.generateToken(req), req, res);
        users.recordLogin(user.getId());
        return new SessionResponse(SessionUser.of(user));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest req, HttpServletResponse res) {
        HttpSession session = req.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
        csrfTokens.saveToken(null, req, res);
    }

    @PostMapping("/password")
    SessionResponse changePassword(@AuthenticationPrincipal CurrentUser user, @Valid @RequestBody PasswordRequest body,
            HttpServletRequest req, HttpServletResponse res) {
        if (failuresByAccount.isExhausted("pw|" + user.getId())) {
            throw ApiException.tooManyRequests("Trop de tentatives. Réessayez dans 15 minutes.");
        }
        try {
            users.changeOwnPassword(user.getId(), body.currentPassword(), body.newPassword());
        } catch (ApiException e) {
            failuresByAccount.tryAcquire("pw|" + user.getId());
            throw e;
        }
        audit.record("PASSWORD_CHANGED", "USER", user.getId(), null);
        sessions.endAllExcept(user.getEmail(), req.getSession().getId());
        CurrentUser fresh = currentUsers.loadUserByUsername(user.getEmail());
        open(UsernamePasswordAuthenticationToken.authenticated(fresh, null, fresh.getAuthorities()), req, res);
        return new SessionResponse(SessionUser.of(fresh));
    }

    private void open(Authentication auth, HttpServletRequest req, HttpServletResponse res) {
        if (auth.getPrincipal() instanceof CurrentUser u) {
            u.eraseCredentials();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, req, res);
    }
}
