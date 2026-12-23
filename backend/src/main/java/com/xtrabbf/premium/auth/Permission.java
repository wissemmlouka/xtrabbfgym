package com.xtrabbf.premium.auth;

/** Constants used in @PreAuthorize expressions; the rows of role_permissions hold the same names. */
public final class Permission {

    public static final String LEADS_READ_ALL = "LEADS_READ_ALL";
    public static final String LEADS_ASSIGN = "LEADS_ASSIGN";
    public static final String LEADS_EXPORT = "LEADS_EXPORT";
    public static final String LEADS_ERASE = "LEADS_ERASE";
    public static final String REPORTS_VIEW = "REPORTS_VIEW";
    public static final String CONTENT_MANAGE = "CONTENT_MANAGE";
    public static final String SETTINGS_MANAGE = "SETTINGS_MANAGE";
    public static final String CAMPAIGNS_MANAGE = "CAMPAIGNS_MANAGE";
    public static final String USERS_MANAGE = "USERS_MANAGE";
    public static final String AUDIT_VIEW = "AUDIT_VIEW";

    private Permission() {
    }
}
