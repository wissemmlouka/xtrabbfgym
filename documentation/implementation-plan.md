# Implementation plan

Written after inspecting the repository and https://xtrabbfpremium.com/, then kept up to date with what was decided.

## What existed

- A first pre-registration site: Node 24 without a framework, SQLite, HTML templates, a small three.js scene, a password-protected list of leads, its own tests.
- Its static demo, published from the `gh-pages` branch.
- Four generated pictures of a gym, a logo exported from the current site as WebP, two fonts.

## What was reused

- **Business facts** from the current site: address, phone, e-mail, hours, Instagram, activity names. They are stored as settings or drafts, and all but the address are marked "to confirm".
- **Lead handling rules**: French messages, Tunisian phone formats, honeypot, consent, no confirmation before the lead is stored.
- **The first version itself**, moved unchanged to `legacy/preinscription-demo`.

The club's logo and the images of its first club come from its current website. See [assets-sources.md](assets-sources.md).

## What was created

1. Public website (Astro), with its own design system and licensed photographs, labelled "Photo d'illustration".
2. API (Spring Boot, PostgreSQL, Flyway).
3. Dashboard (Angular), with its own components.
4. Docker Compose for local use and production, nginx gateway, backup script.
5. Unit, integration, component and browser tests, and this documentation.

## Constraints that shaped the work

| Constraint | Consequence |
| --- | --- |
| Opening date, prices, coaches, amenities and activities are not confirmed | Every such section reads the database and stays hidden, or says that the information is coming, until someone publishes it |
| No photographs of the club | Licensed photographs, replaceable from the dashboard. The "illustration" label goes when a real photograph is uploaded |
| Contact details come from another branch's site | Hidden in production until an administrator confirms each one |
| Leads are personal data | Consent with date and notice version, configurable retention, anonymisation, export restricted to a permission, journal |
| Small team to maintain it | One API, one database, no message broker, no cache server |
| Spring Boot 3 was requested | 3.5 is the last 3.x line and its free support has ended. Plan the move to Spring Boot 4 |

## Decisions

- **Session cookie instead of a token in the browser.** The dashboard and its API share a host name, so an HTTP-only, SameSite=Strict cookie with a CSRF token is simpler and cannot be read by a script.
- **Server rendering for the public site.** Content changed in the dashboard appears within 30 seconds, without a rebuild.
- **Outbox table for e-mail and Meta events.** They are written with the lead, in one transaction, then sent with retries. A mail failure never loses a lead.
- **One content component for seven content types** in the API and in the dashboard, so that publication, ordering and validation behave the same everywhere.
- **Hero without video.** No footage of the club exists. The picture is what a phone should receive in any case.

## Order of work

Inspection, API and database, public website, dashboard, integrations, packaging, end-to-end checks, documentation. The API came before the website so that the form was never connected to anything simulated.

## Not in this release

Online payment, bookings, member and attendance management, the WhatsApp Business API, an English version, and the Arabic text itself. For bookings, class sessions already have their own table with an activity, a coach, a time, a duration and an availability.
