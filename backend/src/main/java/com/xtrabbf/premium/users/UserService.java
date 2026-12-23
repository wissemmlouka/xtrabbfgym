package com.xtrabbf.premium.users;

import com.xtrabbf.premium.audit.AuditService;
import com.xtrabbf.premium.auth.SessionRegistry;
import com.xtrabbf.premium.common.ApiException;
import com.xtrabbf.premium.common.Texts;
import com.xtrabbf.premium.users.UserDtos.CreateUser;
import com.xtrabbf.premium.users.UserDtos.RoleView;
import com.xtrabbf.premium.users.UserDtos.UpdateUser;
import com.xtrabbf.premium.users.UserDtos.UserOption;
import com.xtrabbf.premium.users.UserDtos.UserView;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    /** Rights an administrator can grant to or remove from the MANAGER role. */
    static final Set<String> CONFIGURABLE = Set.of("LEADS_READ_ALL", "LEADS_ASSIGN", "LEADS_EXPORT", "LEADS_ERASE",
            "REPORTS_VIEW", "CONTENT_MANAGE", "SETTINGS_MANAGE", "CAMPAIGNS_MANAGE");

    private final UserRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;
    private final SessionRegistry sessions;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<UserView> list() {
        return users.findAllByOrderByFullNameAsc().stream().map(UserView::of).toList();
    }

    @Transactional(readOnly = true)
    public List<UserOption> assignable() {
        return users.findByEnabledTrueOrderByFullNameAsc().stream()
                .map(u -> new UserOption(u.getId(), u.getFullName())).toList();
    }

    @Transactional
    public UserView create(CreateUser in) {
        String email = in.email().strip().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.invalid("email", "Un compte utilise déjà cette adresse.");
        }
        PasswordPolicy.check("temporaryPassword", in.temporaryPassword(), email);
        User u = new User();
        u.setEmail(email);
        u.setFullName(Texts.line(in.fullName()));
        u.setPasswordHash(encoder.encode(in.temporaryPassword()));
        u.setRoles(resolve(in.roles()));
        users.saveAndFlush(u);
        audit.record("USER_CREATED", "USER", u.getId(), Map.of("roles", in.roles()));
        return UserView.of(u);
    }

    @Transactional
    public UserView update(UUID id, UpdateUser in, UUID actorId) {
        User u = get(id);
        boolean keepsAdmin = in.enabled() && in.roles().contains(RoleCode.ADMIN);
        if (u.hasRole(RoleCode.ADMIN) && !keepsAdmin) {
            if (id.equals(actorId)) {
                throw ApiException.conflict("Vous ne pouvez pas retirer vos propres droits d’administrateur.");
            }
            if (users.countOtherActiveAdmins(id) == 0) {
                throw ApiException.conflict("Il doit rester au moins un administrateur actif.");
            }
        }
        Set<RoleCode> before = u.getRoles().stream().map(Role::getCode).collect(Collectors.toCollection(TreeSet::new));
        boolean wasEnabled = u.isEnabled();
        u.setFullName(Texts.line(in.fullName()));
        u.setEnabled(in.enabled());
        u.setRoles(resolve(in.roles()));
        if (!before.equals(new TreeSet<>(in.roles())) || wasEnabled != in.enabled()) {
            audit.record("USER_PERMISSIONS_CHANGED", "USER", id, Map.of("rolesBefore", before, "rolesAfter", in.roles(),
                    "enabledBefore", wasEnabled, "enabledAfter", in.enabled()));
            sessions.endAll(u.getEmail());
        }
        return UserView.of(u);
    }

    @Transactional
    public void resetPassword(UUID id, String temporaryPassword) {
        User u = get(id);
        PasswordPolicy.check("temporaryPassword", temporaryPassword, u.getEmail());
        u.setPasswordHash(encoder.encode(temporaryPassword));
        u.setMustChangePassword(true);
        audit.record("USER_PASSWORD_RESET", "USER", id, null);
        sessions.endAll(u.getEmail());
    }

    @Transactional
    public void changeOwnPassword(UUID id, String current, String next) {
        User u = get(id);
        if (!encoder.matches(current, u.getPasswordHash())) {
            throw ApiException.invalid("currentPassword", "Mot de passe actuel incorrect.");
        }
        PasswordPolicy.check("newPassword", next, u.getEmail());
        if (encoder.matches(next, u.getPasswordHash())) {
            throw ApiException.invalid("newPassword", "Choisissez un mot de passe différent de l’actuel.");
        }
        u.setPasswordHash(encoder.encode(next));
        u.setMustChangePassword(false);
    }

    @Transactional
    public void recordLogin(UUID id) {
        users.findById(id).ifPresent(u -> u.setLastLoginAt(Instant.now()));
    }

    @Transactional(readOnly = true)
    public List<RoleView> roles() {
        return roles.findAll().stream().sorted((a, b) -> a.getCode().compareTo(b.getCode()))
                .map(r -> new RoleView(r.getCode(), r.getLabel(), new TreeSet<>(r.getPermissions()))).toList();
    }

    @Transactional
    public void updateManagerPermissions(Set<String> permissions) {
        if (!CONFIGURABLE.containsAll(permissions)) {
            throw ApiException.invalid("permissions", "Un des droits demandés ne peut pas être délégué.");
        }
        Role manager = roles.findById(RoleCode.MANAGER).orElseThrow();
        Set<String> before = new TreeSet<>(manager.getPermissions());
        manager.getPermissions().retainAll(permissions);
        manager.getPermissions().addAll(permissions);
        audit.record("ROLE_PERMISSIONS_CHANGED", "ROLE", "MANAGER",
                Map.of("before", before, "after", new TreeSet<>(permissions)));
        users.findByRole(RoleCode.MANAGER).forEach(u -> sessions.endAll(u.getEmail()));
    }

    private User get(UUID id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("Ce compte n’existe pas."));
    }

    private Set<Role> resolve(Set<RoleCode> codes) {
        return codes.stream().map(c -> roles.findById(c).orElseThrow()).collect(Collectors.toSet());
    }
}
