package com.xtrabbf.premium.auth;

import lombok.RequiredArgsConstructor;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;
import org.springframework.stereotype.Component;

/** Ends the open sessions of a user whose rights, password or status changed. */
@Component
@RequiredArgsConstructor
public class SessionRegistry {

    private final FindByIndexNameSessionRepository<? extends Session> sessions;

    public void endAll(String email) {
        sessions.findByPrincipalName(email).keySet().forEach(sessions::deleteById);
    }

    public void endAllExcept(String email, String sessionId) {
        sessions.findByPrincipalName(email).keySet().stream()
                .filter(id -> !id.equals(sessionId))
                .forEach(sessions::deleteById);
    }
}
