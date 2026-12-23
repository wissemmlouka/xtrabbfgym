package com.xtrabbf.premium.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;

import com.xtrabbf.premium.IntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

class OutboxIT extends IntegrationTest {

    @MockitoBean private JavaMailSender mail;
    @Autowired private OutboxDelivery delivery;

    private void recipients(String value) {
        db.update("update site_settings set setting_value = ? where setting_key = 'notification_emails'", value);
    }

    @AfterEach
    void clear() {
        recipients(null);
    }

    @Test
    void mailsTheTeamWithoutThePhoneNumber() throws Exception {
        recipients("equipe@example.test, direction@example.test");
        UUID lead = newLead("Amel", "20 123 456");
        assertThat(delivery.deliverNext()).isTrue();
        assertThat(delivery.deliverNext()).isFalse();
        ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mail).send(sent.capture());
        assertThat(sent.getValue().getTo()).containsExactly("equipe@example.test", "direction@example.test");
        assertThat(sent.getValue().getText()).contains("/prospects/" + lead).doesNotContain("20123456");
        assertThat(count("outbox_messages where status = 'SENT'")).isOne();
    }

    @Test
    void aMailOutageKeepsTheLeadAndRetriesLater() throws Exception {
        recipients("equipe@example.test");
        doThrow(new MailSendException("down")).when(mail).send(any(SimpleMailMessage.class));
        newLead("Amel", "20 123 456");
        delivery.deliverNext();
        assertThat(count("leads")).isOne();
        assertThat(count("outbox_messages where status = 'PENDING' and attempts = 1 and next_attempt_at > now()")).isOne();
    }
}
