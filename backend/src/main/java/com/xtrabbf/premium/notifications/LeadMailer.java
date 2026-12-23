package com.xtrabbf.premium.notifications;

import com.xtrabbf.premium.common.AppProperties;
import com.xtrabbf.premium.leads.Lead;
import com.xtrabbf.premium.settings.SettingsService;
import java.time.format.DateTimeFormatter;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/** Tells the team a request arrived. Contact details stay in the CRM: the mail only links to the lead. */
@Slf4j
@Component
@RequiredArgsConstructor
class LeadMailer {

    private final ObjectProvider<JavaMailSender> sender;
    private final SettingsService settings;
    private final AppProperties app;

    @Value("${spring.mail.host:}")
    private String host;

    /** @return false when e-mail is not configured */
    boolean send(Lead lead, boolean returning) {
        List<String> to = settings.notificationEmails();
        JavaMailSender mail = sender.getIfAvailable();
        if (mail == null || !StringUtils.hasText(host) || !StringUtils.hasText(app.mailFrom()) || to.isEmpty()) {
            log.info("E-mail notification skipped: SMTP_HOST, MAIL_FROM or the recipient list is empty");
            return false;
        }
        SimpleMailMessage m = new SimpleMailMessage();
        m.setFrom(app.mailFrom());
        m.setTo(to.toArray(String[]::new));
        String name = lead.getFullName().replaceAll("[\\r\\n]", " ");
        m.setSubject(returning ? "Nouvelle demande d’un prospect déjà connu : " + name : "Nouveau prospect : " + name);
        m.setText("""
                %s vient d’envoyer une demande depuis le site, le %s.

                Provenance : %s

                Ouvrir la fiche : %s/prospects/%s
                """.formatted(name,
                DateTimeFormatter.ofPattern("dd/MM/yyyy 'à' HH:mm").withZone(app.timezone()).format(lead.getConsentTimestamp()),
                lead.getSource(), app.adminUrl().replaceAll("/$", ""), lead.getId()));
        mail.send(m);
        return true;
    }
}
