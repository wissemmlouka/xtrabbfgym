package com.xtrabbf.premium.users;

import com.xtrabbf.premium.auth.CurrentUser;
import com.xtrabbf.premium.users.UserDtos.CreateUser;
import com.xtrabbf.premium.users.UserDtos.ManagerPermissions;
import com.xtrabbf.premium.users.UserDtos.ResetPassword;
import com.xtrabbf.premium.users.UserDtos.RoleView;
import com.xtrabbf.premium.users.UserDtos.UpdateUser;
import com.xtrabbf.premium.users.UserDtos.UserOption;
import com.xtrabbf.premium.users.UserDtos.UserView;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasAuthority('USERS_MANAGE')")
@RequiredArgsConstructor
public class UserController {

    private final UserService service;

    @GetMapping
    List<UserView> list() {
        return service.list();
    }

    @GetMapping("/assignable")
    @PreAuthorize("hasAuthority('LEADS_ASSIGN')")
    List<UserOption> assignable() {
        return service.assignable();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    UserView create(@Valid @RequestBody CreateUser body) {
        return service.create(body);
    }

    @PutMapping("/{id}")
    UserView update(@PathVariable UUID id, @Valid @RequestBody UpdateUser body, @AuthenticationPrincipal CurrentUser me) {
        return service.update(id, body, me.getId());
    }

    @PostMapping("/{id}/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetPassword(@PathVariable UUID id, @Valid @RequestBody ResetPassword body) {
        service.resetPassword(id, body.temporaryPassword());
    }

    @GetMapping("/roles")
    List<RoleView> roles() {
        return service.roles();
    }

    @PutMapping("/roles/manager")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateManager(@Valid @RequestBody ManagerPermissions body) {
        service.updateManagerPermissions(body.permissions());
    }
}
