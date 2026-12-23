package com.xtrabbf.premium.auth;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.Getter;
import org.springframework.security.core.CredentialsContainer;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/** Authenticated employee, stored in the server-side session. */
@Getter
public class CurrentUser implements UserDetails, CredentialsContainer {

    private static final long serialVersionUID = 1L;

    private final UUID id;
    private final String email;
    private final String fullName;
    private final boolean enabled;
    private final boolean mustChangePassword;
    private final Set<String> roles;
    private final Set<String> permissions;
    private String password;

    public CurrentUser(UUID id, String email, String fullName, String password, boolean enabled,
            boolean mustChangePassword, Set<String> roles, Set<String> permissions) {
        this.id = id;
        this.email = email;
        this.fullName = fullName;
        this.password = password;
        this.enabled = enabled;
        this.mustChangePassword = mustChangePassword;
        this.roles = Set.copyOf(roles);
        this.permissions = Set.copyOf(permissions);
    }

    public boolean can(String permission) {
        return permissions.contains(permission);
    }

    @Override
    public List<SimpleGrantedAuthority> getAuthorities() {
        return permissions.stream().map(SimpleGrantedAuthority::new).toList();
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public void eraseCredentials() {
        password = null;
    }
}
