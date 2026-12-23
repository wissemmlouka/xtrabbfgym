package com.xtrabbf.premium.auth;

import com.xtrabbf.premium.users.User;
import com.xtrabbf.premium.users.UserRepository;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CurrentUserService implements UserDetailsService {

    private final UserRepository users;

    @Override
    @Transactional(readOnly = true)
    public CurrentUser loadUserByUsername(String email) {
        User u = users.findByEmailIgnoreCase(email.strip())
                .orElseThrow(() -> new UsernameNotFoundException("unknown user"));
        Set<String> permissions = new TreeSet<>();
        u.getRoles().forEach(r -> permissions.addAll(r.getPermissions()));
        return new CurrentUser(u.getId(), u.getEmail(), u.getFullName(), u.getPasswordHash(), u.isEnabled(),
                u.isMustChangePassword(), u.getRoles().stream().map(r -> r.getCode().name()).collect(Collectors.toSet()),
                permissions);
    }
}
