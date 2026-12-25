# Architecture

```mermaid
flowchart LR
  V[Visitor] -->|public host| G[nginx gateway]
  T[Club team] -->|dashboard host| G
  G -->|pages| W[Website<br>Astro]
  G -->|files| A[Dashboard<br>Angular]
  G -->|/api/public| B[API<br>Spring Boot]
  G -->|/api/admin, dashboard host only| B
  W -->|published content| B
  B --> P[(PostgreSQL)]
  B --> F[(Photographs)]
  B -.->|outbox| M[E-mail server]
  B -.->|outbox, with consent| X[Meta Conversions API]
```

One API, one database, two front ends. The API is a modular monolith: a package per subject, no network call between them.

## Gateway

The public host serves the website and `/api/public`. It answers 404 for `/api/admin` and for the health probe. The dashboard host serves the Angular files and `/api/admin`. Both send a content security policy, and the dashboard asks not to be indexed. In production, HTTP redirects to HTTPS.

## API (`backend`)

| Package | Subject |
| --- | --- |
| `auth`, `users` | Sign-in, session, permissions, team |
| `leads`, `followups`, `campaigns` | Enquiries, history, reminders, attribution |
| `dashboard` | Figures, always computed from the tables |
| `activities`, `coaches`, `schedule`, `memberships`, `gallery`, `testimonials`, `faqs` | Site content, on the shared base in `common/content` |
| `settings`, `media`, `site` | Configurable information, photographs, and what the public site may read |
| `notifications` | Outbox, e-mail, Meta Conversions API |
| `audit` | Journal of important actions |
| `demo` | Loads the fictitious leads when `DEMO_MODE=true` |

Controllers receive and return records, never JPA entities. Services hold the transactions. Errors follow RFC 9457 with a stable `code` and a French message.

### What happens when a visitor sends the form

1. The browser checks the fields and sends a `submissionId` that stays the same if the visitor retries.
2. The API checks everything again, then the honeypot and the limit per IP address.
3. In one transaction, locked on the phone number: the lead is created, or completed if that number already has an open one. The consent, the origin, the history and the notifications are written with it.
4. The API answers 201. Only then does the site show the confirmation and send `generate_lead`.
5. Every ten seconds, a background task sends pending notifications. It retries up to 8 times, waiting longer each time.

The same `submissionId` sent twice creates one lead.

### Security

- Passwords: BCrypt, cost 12. At least 12 characters. Six failures per account, or 30 per IP address, block sign-in for 15 minutes.
- Session: stored in PostgreSQL, in an HTTP-only, SameSite=Strict cookie. Writes need the CSRF token.
- Every administration route needs a session. Permissions are checked on the server, and the dashboard only hides what they forbid.
- A sales agent reaches only the leads assigned to them, in lists, details, follow-ups and figures.
- Uploaded pictures are decoded and written again, which drops metadata and anything that is not an image.
- The new-lead e-mail does not contain the phone number.

| Permission | Administrator | Manager | Sales agent |
| --- | --- | --- | --- |
| Assigned leads and follow-ups | yes | yes | yes |
| All leads, assignment, export | yes | yes, configurable | no |
| Team results | yes | yes, configurable | no |
| Content, settings, campaigns | yes | yes, configurable | no |
| Anonymise or delete leads | yes | no, can be granted | no |
| Team, journal | yes | never | no |

## Public website (`apps/public-website`)

- `views/Home.astro` puts the sections together. Each component receives data and shows nothing when there is none.
- `lib/api.ts` reads published content and keeps it for `CONTENT_CACHE_SECONDS`. If the API stops answering, the last known content stays online.
- `scripts/` holds the only JavaScript: menu, gallery, filters, form, consent and events.
- `styles/global.css` holds the colours, type and spacing.

Google Analytics and Meta Pixel load only when an identifier is set in the dashboard **and** the visitor accepts.

| Event | When |
| --- | --- |
| `page_view` | Page opened, sent by the tags themselves |
| `view_memberships` | Memberships section seen |
| `lead_form_start` | First field filled in |
| `generate_lead` | The API confirmed that the request is stored |
| `book_visit` | Sent as well when the request is for a visit |
| `whatsapp_click`, `phone_click`, `directions_click` | Link used |
| `membership_conversion` | Lead moved to "Inscrit" in the dashboard. Sent by the server to Meta, only if the visitor accepted |

The browser and the server send Meta the same event identifier, so that a lead counts once.

### Pictures

`scripts/photos.json` lists the licensed photographs: name, Pexels number and crop. `npm run images` downloads them and writes the AVIF and WebP sizes to `public/images`, thumbnails for the dashboard, and `src/lib/pictures.json`: sizes available, dimensions, and a blurred preview of about a hundred bytes that is shown until the file arrives. Photographs are never retouched. Sources, licence and what still needs the club's agreement: [assets-sources.md](assets-sources.md).

The home screen shows `hero`, or `hero-portrait` on upright screens. A photograph chosen in the dashboard (`hero_image`) replaces both.

The club's films are silent loops. They are fetched when they come near the screen and stop when they leave it. With "reduce motion" or data saving turned on, they wait for a press.

### Adding Arabic

The layout already uses logical CSS properties and sets `dir` from the locale. To launch it:

1. Have a native speaker complete `src/i18n/ar.ts`. Missing keys fall back to French.
2. Set `ar.enabled` to `true` in `src/i18n/index.ts` and add the pages under `src/pages/ar/`.
3. Add an Arabic typeface: the two current ones have no Arabic letters.
4. Content typed in the dashboard exists in one language. It needs Arabic columns, or a translation table, before it can appear in both.

## Dashboard (`apps/admin-dashboard`)

- `core`: session, guards, interceptor, page frame, models.
- `shared`: tables, dialogs, form fields, states, chart.
- `features`: one lazily loaded folder per area.

`core/api/crud-api.service.ts` is the generic service for lists, creation, editing, publication, ordering and deletion. A content type adds its fields and columns in `features/content` and gets the rest. Leads and follow-ups have their own services, because they follow a workflow instead.

Lists are paginated, sorted and filtered by the server. Filters live in the address, so a view can be bookmarked.

## Adding a type of content

1. Migration for the table, with `published` and `sort_order`.
2. In `backend`, an entity, a repository, a service extending the shared content service, and a controller extending `ContentController`.
3. Its public form in `site`.
4. In `apps/admin-dashboard`, its definition in `features/content`.
5. In `apps/public-website`, its type in `lib/types.ts` and a component.
