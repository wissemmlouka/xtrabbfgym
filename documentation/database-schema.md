# Database

PostgreSQL 17. Flyway applies the migrations in `backend/src/main/resources/db/migration` when the API starts, and Hibernate then only checks that the entities match.

| Migration | Content |
| --- | --- |
| `V1__schema.sql` | All tables, constraints and indexes |
| `V2__reference_data.sql` | Roles and permissions, settings, and unpublished drafts of activities, memberships, gallery and questions |

`db/demo/demo-data.sql` is not a migration. It is loaded only when `DEMO_MODE=true`, and its rows have `leads.is_demo = true`.

Never edit a migration that has run in production. Add `V3__...sql`.

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : given
  roles ||--o{ role_permissions : grants
  users |o--o{ leads : "is assigned"
  campaigns |o--o{ leads : brings
  leads ||--o{ lead_submissions : "received as"
  leads ||--o{ lead_activities : history
  leads ||--o{ lead_status_history : statuses
  leads ||--o{ follow_ups : plans
  leads |o--o{ outbox_messages : notifies
  activities ||--o{ class_sessions : scheduled
  coaches |o--o{ class_sessions : leads
```

## Leads

| Table | Role |
| --- | --- |
| `leads` | One row per open request. Contact, wishes, status, person in charge, origin, consent (date, notice version, advertising) |
| `lead_submissions` | One row per accepted form, keyed by the browser's identifier. Makes retries harmless |
| `lead_activities` | The timeline shown in the dashboard: notes, calls, messages, changes |
| `lead_status_history` | Every status change with its author, date and note. Used for the conversion trend |
| `follow_ups` | Reminders: date, person, note, state (`PENDING`, `DONE`, `CANCELLED`) |
| `campaigns` | Campaign names matched on source, medium and identifier |
| `outbox_messages` | E-mails and Meta events to send, with attempts and last error |

Statuses: `NEW`, `CONTACTED`, `INTERESTED`, `VISIT_BOOKED`, `CONVERTED`, `LOST`. A new request from a phone number whose lead is closed creates a new lead. Otherwise it completes the open one.

`email` exists for imports or later use. The form does not ask for it.

### Retention

`lead_retention_months` in the settings (24 until the club decides) defines which leads are due. An administrator applies it from the dashboard: name, phone, e-mail and message are erased, statistics remain, and the row gets `anonymized_at`. Nothing is erased automatically. A lead can also be anonymised or deleted on its own.

## Site content

`activities`, `coaches`, `class_sessions`, `membership_plans`, `gallery_images`, `testimonials` and `faqs` share `published`, `sort_order`, dates and `version`. Constraints repeat the important publication rules: no published membership without a price, no published testimonial without consent, no published question without an answer.

`site_settings` holds the configurable information. `needs_verification` marks what management must confirm. The public site receives such a value only once `verified_at` is set. Changing the value clears the confirmation.

`media_assets` describes the uploaded photographs. The files are on the `media` volume.

## Operations

- `audit_logs`: who did what and when. No route changes or deletes them.
- `spring_session`, `spring_session_attributes`: open sessions.
- `users`, `roles`, `user_roles`, `role_permissions`: accounts and rights.

## Conventions

- Business tables use UUID keys. Dates with a time are `timestamptz`, stored in UTC.
- `version` detects two people editing the same row: the second receives a 409.
- Indexes cover status, creation date, phone, person in charge, campaign, source and follow-up date. Name and phone search uses trigram indexes (`pg_trgm`).
