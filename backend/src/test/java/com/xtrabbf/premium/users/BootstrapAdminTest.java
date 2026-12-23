package com.xtrabbf.premium.users;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.xtrabbf.premium.common.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

class BootstrapAdminTest {

    @Test
    void namesTheVariableWhenTheFirstPasswordIsTooWeak() {
        AppProperties app = mock(AppProperties.class);
        when(app.bootstrapAdmin()).thenReturn(new AppProperties.BootstrapAdmin("equipe@example.test", "court", null));
        UserRepository users = mock(UserRepository.class);

        assertThatThrownBy(() -> new BootstrapAdmin(app, users, mock(RoleRepository.class), mock(PasswordEncoder.class)).run(null))
                .hasMessageContaining("BOOTSTRAP_ADMIN_PASSWORD").hasMessageContaining("12");
        verify(users, never()).save(any());
    }
}
