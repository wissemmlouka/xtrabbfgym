package com.xtrabbf.premium.users;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

public final class UserDtos {

    private UserDtos() {
    }

    public record UserView(UUID id, String email, String fullName, boolean enabled, boolean mustChangePassword,
            Set<RoleCode> roles, Instant lastLoginAt, Instant createdAt) {

        static UserView of(User u) {
            return new UserView(u.getId(), u.getEmail(), u.getFullName(), u.isEnabled(), u.isMustChangePassword(),
                    u.getRoles().stream().map(Role::getCode).collect(Collectors.toSet()), u.getLastLoginAt(),
                    u.getCreatedAt());
        }
    }

    public record UserOption(UUID id, String fullName) {
    }

    public record RoleView(RoleCode code, String label, Set<String> permissions) {
    }

    public record CreateUser(
            @NotBlank(message = "Indiquez une adresse e-mail.") @Email(message = "Adresse e-mail invalide.") @Size(max = 100, message = "100 caractères au plus.") String email,
            @NotBlank(message = "Indiquez le nom.") @Size(max = 120, message = "120 caractères au plus.") String fullName,
            @NotBlank(message = "Choisissez un mot de passe provisoire.") String temporaryPassword,
            @NotEmpty(message = "Choisissez un rôle.") Set<@NotNull RoleCode> roles) {
    }

    public record UpdateUser(
            @NotBlank(message = "Indiquez le nom.") @Size(max = 120, message = "120 caractères au plus.") String fullName,
            boolean enabled,
            @NotEmpty(message = "Choisissez un rôle.") Set<@NotNull RoleCode> roles) {
    }

    public record ResetPassword(@NotBlank(message = "Choisissez un mot de passe provisoire.") String temporaryPassword) {
    }

    public record ManagerPermissions(@NotNull Set<@NotNull String> permissions) {
    }
}
