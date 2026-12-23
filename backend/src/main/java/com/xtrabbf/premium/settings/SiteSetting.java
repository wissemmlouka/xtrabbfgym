package com.xtrabbf.premium.settings;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.UpdateTimestamp;

@Getter
@Setter
@Entity
@Table(name = "site_settings")
public class SiteSetting {

    public enum Type { TEXT, LONG_TEXT, PHONE, EMAIL, EMAIL_LIST, URL, IMAGE, DATE, NUMBER, HOURS, PHASE }

    @Id
    @Column(name = "setting_key")
    private String key;
    @Column(name = "setting_value")
    private String value;
    @Enumerated(EnumType.STRING)
    @Column(name = "value_type")
    private Type type;
    @Column(name = "setting_group")
    private String group;
    private String label;
    private String helpText;
    @Column(name = "is_public")
    private boolean publicSetting;
    private boolean needsVerification;
    private Instant verifiedAt;
    private UUID verifiedBy;
    private int sortOrder;
    @UpdateTimestamp
    private Instant updatedAt;
    @Version
    private long version;

    boolean isVerified() {
        return !needsVerification || verifiedAt != null;
    }
}
