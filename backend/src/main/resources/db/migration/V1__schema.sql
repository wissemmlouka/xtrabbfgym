create extension if not exists pg_trgm;

-- Users and permissions ------------------------------------------------------
create table roles (
    code  varchar(30) primary key,
    label varchar(60) not null
);

create table role_permissions (
    role_code  varchar(30) not null references roles (code) on delete cascade,
    permission varchar(40) not null,
    primary key (role_code, permission)
);

create table users (
    id                   uuid primary key,
    email                varchar(190) not null,
    full_name            varchar(120) not null,
    password_hash        varchar(200) not null,
    enabled              boolean      not null default true,
    must_change_password boolean      not null default true,
    last_login_at        timestamptz,
    created_at           timestamptz  not null default now(),
    updated_at           timestamptz  not null default now(),
    version              bigint       not null default 0
);
create unique index ux_users_email on users (lower(email));

create table user_roles (
    user_id   uuid        not null references users (id) on delete cascade,
    role_code varchar(30) not null references roles (code),
    primary key (user_id, role_code)
);

-- Acquisition ----------------------------------------------------------------
create table campaigns (
    id         uuid primary key,
    name       varchar(120) not null,
    source     varchar(80)  not null,
    medium     varchar(80)  not null,
    identifier varchar(120) not null,
    start_date date,
    end_date   date,
    active     boolean      not null default true,
    created_at timestamptz  not null default now(),
    updated_at timestamptz  not null default now(),
    version    bigint       not null default 0,
    constraint ck_campaign_dates check (end_date is null or start_date is null or end_date >= start_date)
);
create unique index ux_campaigns_utm on campaigns (lower(identifier), lower(source), lower(medium));

create table leads (
    id                            uuid primary key,
    full_name                     varchar(120) not null,
    phone_number                  varchar(20),
    email                         varchar(190),
    request_type                  varchar(20)  not null default 'LAUNCH_OFFER',
    fitness_objective             varchar(30),
    preferred_membership_duration varchar(20),
    message                       varchar(1000),
    status                        varchar(20)  not null default 'NEW',
    assigned_user_id              uuid references users (id) on delete set null,
    campaign_id                   uuid references campaigns (id) on delete set null,
    source                        varchar(80)  not null default 'direct',
    medium                        varchar(80),
    campaign_name                 varchar(120),
    landing_page                  varchar(300),
    referrer                      varchar(300),
    consent_given                 boolean      not null,
    consent_timestamp             timestamptz  not null,
    consent_version               varchar(30)  not null,
    marketing_consent             boolean      not null default false,
    is_demo                       boolean      not null default false,
    last_interaction_at           timestamptz,
    anonymized_at                 timestamptz,
    created_at                    timestamptz  not null default now(),
    updated_at                    timestamptz  not null default now(),
    version                       bigint       not null default 0,
    constraint ck_leads_status check (status in ('NEW', 'CONTACTED', 'INTERESTED', 'VISIT_BOOKED', 'CONVERTED', 'LOST')),
    constraint ck_leads_phone check (phone_number is not null or anonymized_at is not null),
    constraint ck_leads_consent check (consent_given)
);
create index ix_leads_status_created on leads (status, created_at desc);
create index ix_leads_created on leads (created_at desc);
create index ix_leads_phone on leads (phone_number);
create index ix_leads_assigned on leads (assigned_user_id, created_at desc);
create index ix_leads_campaign on leads (campaign_id);
create index ix_leads_source on leads (source);
create index ix_leads_name_trgm on leads using gin (full_name gin_trgm_ops);
create index ix_leads_phone_trgm on leads using gin (phone_number gin_trgm_ops);

-- One row per accepted form submission: makes browser retries idempotent.
create table lead_submissions (
    submission_key uuid primary key,
    lead_id        uuid        not null references leads (id) on delete cascade,
    created_at     timestamptz not null default now()
);
create index ix_lead_submissions_lead on lead_submissions (lead_id);

create table lead_activities (
    id              uuid primary key,
    lead_id         uuid        not null references leads (id) on delete cascade,
    user_id         uuid        references users (id) on delete set null,
    activity_type   varchar(30) not null,
    description     varchar(2000),
    previous_status varchar(20),
    new_status      varchar(20),
    created_at      timestamptz not null default now()
);
create index ix_lead_activities_lead on lead_activities (lead_id, created_at desc);
create index ix_lead_activities_user on lead_activities (user_id);

create table lead_status_history (
    id              uuid primary key,
    lead_id         uuid        not null references leads (id) on delete cascade,
    previous_status varchar(20),
    new_status      varchar(20) not null,
    changed_by      uuid        references users (id) on delete set null,
    note            varchar(2000),
    changed_at      timestamptz not null default now()
);
create index ix_status_history_lead on lead_status_history (lead_id, changed_at);
create index ix_status_history_new_status on lead_status_history (new_status, changed_at);
create index ix_status_history_user on lead_status_history (changed_by);

create table follow_ups (
    id               uuid primary key,
    lead_id          uuid        not null references leads (id) on delete cascade,
    assigned_user_id uuid        references users (id) on delete set null,
    scheduled_at     timestamptz not null,
    status           varchar(20) not null default 'PENDING',
    note             varchar(1000),
    completed_at     timestamptz,
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now(),
    version          bigint      not null default 0,
    constraint ck_follow_ups_status check (status in ('PENDING', 'DONE', 'CANCELLED'))
);
create index ix_follow_ups_due on follow_ups (status, scheduled_at);
create index ix_follow_ups_lead on follow_ups (lead_id, status, scheduled_at);
create index ix_follow_ups_assigned on follow_ups (assigned_user_id, status, scheduled_at);

-- Website content -------------------------------------------------------------
create table media_assets (
    id            uuid primary key,
    original_name varchar(200) not null,
    width         integer      not null,
    height        integer      not null,
    size_bytes    bigint       not null,
    uploaded_by   uuid references users (id) on delete set null,
    created_at    timestamptz  not null default now()
);

create table activities (
    id            uuid primary key,
    name          varchar(80)  not null,
    description   varchar(600),
    category      varchar(20)  not null,
    objectives    varchar(30)[] not null default '{}',
    image_url     varchar(300),
    illustrative  boolean      not null default true,
    availability  varchar(20)  not null default 'TO_CONFIRM',
    schedule_note varchar(200),
    published     boolean      not null default false,
    sort_order    integer      not null default 0,
    created_at    timestamptz  not null default now(),
    updated_at    timestamptz  not null default now(),
    version       bigint       not null default 0
);
create unique index ux_activities_name on activities (lower(name));

create table coaches (
    id                      uuid primary key,
    full_name               varchar(120) not null,
    title                   varchar(120),
    specialization          varchar(160),
    biography               varchar(800),
    qualifications          varchar(200)[] not null default '{}',
    qualifications_verified boolean      not null default false,
    photo_url               varchar(300),
    published               boolean      not null default false,
    sort_order              integer      not null default 0,
    created_at              timestamptz  not null default now(),
    updated_at              timestamptz  not null default now(),
    version                 bigint       not null default 0
);

create table class_sessions (
    id               uuid primary key,
    activity_id      uuid        not null references activities (id) on delete cascade,
    coach_id         uuid        references coaches (id) on delete set null,
    day_of_week      smallint    not null check (day_of_week between 1 and 7),
    start_time       time        not null,
    duration_minutes integer     not null check (duration_minutes between 5 and 300),
    availability     varchar(20) not null default 'OPEN',
    published        boolean     not null default false,
    sort_order       integer     not null default 0,
    created_at       timestamptz not null default now(),
    updated_at       timestamptz not null default now(),
    version          bigint      not null default 0
);
create index ix_class_sessions_activity on class_sessions (activity_id);
create index ix_class_sessions_coach on class_sessions (coach_id);

create table membership_plans (
    id          uuid primary key,
    name        varchar(80)    not null,
    duration    varchar(20)    not null,
    price       numeric(10, 3) check (price > 0),
    benefits    varchar(200)[] not null default '{}',
    conditions  varchar(600),
    recommended boolean        not null default false,
    cta_label   varchar(60),
    published   boolean        not null default false,
    sort_order  integer        not null default 0,
    created_at  timestamptz    not null default now(),
    updated_at  timestamptz    not null default now(),
    version     bigint         not null default 0,
    constraint ck_plan_published_price check (not published or price is not null)
);

create table gallery_images (
    id           uuid primary key,
    title        varchar(80)  not null,
    caption      varchar(240),
    alt_text     varchar(240),
    image_url    varchar(300),
    illustrative boolean      not null default true,
    published    boolean      not null default false,
    sort_order   integer      not null default 0,
    created_at   timestamptz  not null default now(),
    updated_at   timestamptz  not null default now(),
    version      bigint       not null default 0
);

create table testimonials (
    id                uuid primary key,
    display_name      varchar(80)  not null,
    content           varchar(600) not null,
    rating            smallint check (rating between 1 and 5),
    origin            varchar(120),
    photo_url         varchar(300),
    photo_permission  boolean      not null default false,
    consent_confirmed boolean      not null default false,
    published         boolean      not null default false,
    sort_order        integer      not null default 0,
    created_at        timestamptz  not null default now(),
    updated_at        timestamptz  not null default now(),
    version           bigint       not null default 0,
    constraint ck_testimonial_consent check (not published or consent_confirmed)
);

create table faqs (
    id         uuid primary key,
    question   varchar(200) not null,
    answer     varchar(1500),
    published  boolean      not null default false,
    sort_order integer      not null default 0,
    created_at timestamptz  not null default now(),
    updated_at timestamptz  not null default now(),
    version    bigint       not null default 0,
    constraint ck_faq_published_answer check (not published or answer is not null)
);

create table site_settings (
    setting_key        varchar(60) primary key,
    setting_value      varchar(4000),
    value_type         varchar(20)  not null,
    setting_group      varchar(30)  not null,
    label              varchar(120) not null,
    help_text          varchar(300),
    is_public          boolean      not null default true,
    needs_verification boolean      not null default false,
    verified_at        timestamptz,
    verified_by        uuid references users (id) on delete set null,
    sort_order         integer      not null default 0,
    updated_at         timestamptz  not null default now(),
    version            bigint       not null default 0
);

-- Operations --------------------------------------------------------------------
create table audit_logs (
    id          uuid primary key,
    user_id     uuid references users (id) on delete set null,
    user_name   varchar(120),
    action      varchar(50) not null,
    entity_type varchar(40) not null,
    entity_id   varchar(60),
    details     jsonb,
    created_at  timestamptz not null default now()
);
create index ix_audit_created on audit_logs (created_at desc);
create index ix_audit_action on audit_logs (action, created_at desc);

-- Notifications are written in the same transaction as the lead, then delivered with retries.
create table outbox_messages (
    id              uuid primary key,
    kind            varchar(30) not null,
    lead_id         uuid references leads (id) on delete cascade,
    payload         jsonb,
    status          varchar(20) not null default 'PENDING',
    attempts        integer     not null default 0,
    next_attempt_at timestamptz not null default now(),
    last_error      varchar(500),
    created_at      timestamptz not null default now(),
    processed_at    timestamptz
);
create index ix_outbox_pending on outbox_messages (next_attempt_at) where status = 'PENDING';
create index ix_outbox_lead on outbox_messages (lead_id);

-- Spring Session JDBC (official PostgreSQL schema)
create table spring_session (
    primary_id            char(36) not null primary key,
    session_id            char(36) not null,
    creation_time         bigint   not null,
    last_access_time      bigint   not null,
    max_inactive_interval int      not null,
    expiry_time           bigint   not null,
    principal_name        varchar(100)
);
create unique index spring_session_ix1 on spring_session (session_id);
create index spring_session_ix2 on spring_session (expiry_time);
create index spring_session_ix3 on spring_session (principal_name);

create table spring_session_attributes (
    session_primary_id char(36)     not null references spring_session (primary_id) on delete cascade,
    attribute_name     varchar(200) not null,
    attribute_bytes    bytea        not null,
    primary key (session_primary_id, attribute_name)
);
