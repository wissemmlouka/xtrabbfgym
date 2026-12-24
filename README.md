# XTRA BBF Premium

Public website, lead management and dashboard for XTRA BBF Gym Premium, La Marsa.

| Application | Folder | What it does |
| --- | --- | --- |
| Public website | `apps/public-website` | Presents the club in French and records enquiries. Astro 7, TypeScript, server rendered. |
| Dashboard | `apps/admin-dashboard` | Leads, follow-ups, results, campaigns, site content, settings, team, journal. Angular 22. |
| API | `backend` | Business rules, security, e-mail, statistics. Java 21, Spring Boot 3.5, PostgreSQL 17, Flyway. |
| Gateway | `infrastructure/nginx` | Serves the dashboard and routes both host names. nginx. |

`legacy/preinscription-demo` is the first version of the site (Node). It is independent and still works. The published demo on the `gh-pages` branch comes from it.

Further reading, in `documentation/`: [implementation plan](documentation/implementation-plan.md), [architecture](documentation/architecture.md), [database](documentation/database-schema.md), [API](documentation/api-documentation.md), [deployment](documentation/deployment-guide.md), [guide de l'utilisateur](documentation/user-guide.md) (in French, for the club's team).

## Run everything with Docker

Needs Docker with Compose 2.24 or later.

```bash
cp .env.example .env      # fill in the three required values
docker compose up -d --build
```

- Website: http://localhost:8080
- Dashboard: http://localhost:8081

Migrations run when the API starts. Stop with `docker compose down`; the data stays in Docker volumes.

### See it with demonstration data

The shortest way is `./tools/demo.sh`: it creates its own settings and prints the addresses, the e-mail and the password. By hand:

Set `DEMO_MODE=true` in `.env` **before the first start**. The API then adds fictitious leads and follow-ups, and labels them "Démo" wherever they appear. The website carries the word "Maquette", explains it in the footer, and asks search engines not to index it. Contact details that are still to be confirmed are visible in this mode only, for the presentation.

Never turn it on for a database that will hold real leads: use a separate `.env` and `docker compose -p xtra-bbf-demo` for the demonstration.

## Online versions

- **Preview of the website.** `.github/workflows/preview.yml` runs on every push to `premium-platform` or `main`. It starts the platform with demonstration data, copies the pages and publishes them at https://wissemmlouka.github.io/xtrabbfgym/premium/. GitHub Pages serves files only, so this preview has no API: its form checks the answers and says that nothing is sent, and there is no dashboard.
- **Everything, dashboard included, in the browser.** On GitHub, open the branch, then Code, Codespaces, Create codespace. `tools/demo.sh` starts by itself and prints the addresses, the e-mail and the password. A codespace uses the free monthly hours of the GitHub account: stop it after use.

For the real site, see the [deployment guide](documentation/deployment-guide.md).

## First administrator

`BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` create one administrator when the database has no user. The password needs at least 12 characters and must not contain the part of the address before the @. It must be replaced at first sign-in, except in demonstration mode. Once the account exists, remove both values from `.env`. Create the other accounts in the dashboard, under Équipe.

If nobody can sign in any more, an administrator's password can be replaced only through the database. See the deployment guide.

## Develop

Needs Docker, Java 21, Maven 3.9, Node 22.12 or later, and a `.env` file.

```bash
./tools/dev.sh            # Linux, macOS, or Git Bash / WSL on Windows
```

This starts PostgreSQL and an e-mail catcher in Docker, then the three applications with reloading on change:

- Website http://localhost:4321
- Dashboard http://localhost:4200
- API http://localhost:8080, documentation at `/swagger-ui.html`
- E-mails http://localhost:8025

To run them one by one instead:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db mailpit

cd backend                # the API reads environment variables, not .env
export DATABASE_PASSWORD=... BOOTSTRAP_ADMIN_EMAIL=... BOOTSTRAP_ADMIN_PASSWORD=... COOKIE_SECURE=false
mvn spring-boot:run

cd apps/public-website && npm ci && npm run dev
cd apps/admin-dashboard && npm ci && npm start
```

In PowerShell, write `$env:DATABASE_PASSWORD="..."` instead of `export`.

The Docker stack and the development API both use port 8080. Stop one before starting the other, or change `PUBLIC_PORT`.

## Test

```bash
cd backend && mvn verify                          # unit and integration tests; needs Docker for a throwaway PostgreSQL
cd apps/public-website && npm test && npm run build
cd apps/admin-dashboard && npm test && npm run build
```

The end-to-end tests drive a real browser against a running Docker stack. They write to its database, so start it with `DEMO_MODE=true` and raise `LEAD_RATE_PER_MINUTE` to 60:

```bash
cd e2e && npm ci && npx playwright install chromium
ADMIN_EMAIL=... ADMIN_PASSWORD=... npm test
```

They cover a visitor's request until the dashboard's figures change, the refusal of anonymous access, content publication, and every main screen on phone, tablet and desktop, with accessibility checks.

## Environment variables

Only the first three are required. An empty optional value turns the feature off.

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_PASSWORD` | none | Password of the PostgreSQL user. Set once: PostgreSQL keeps the first one. |
| `BOOTSTRAP_ADMIN_EMAIL` | none | Address of the first administrator. |
| `BOOTSTRAP_ADMIN_PASSWORD` | none | Temporary password of the first administrator. |
| `BOOTSTRAP_ADMIN_NAME` | `Administrateur` | Name shown for that account. |
| `SITE_URL` | `http://localhost:8080` | Public address of the website: canonical links, sitemap, campaign links, accepted form origin. Production uses `PUBLIC_HOST`. |
| `ADMIN_URL` | `http://localhost:8081` | Address of the dashboard, used in e-mails. Production uses `ADMIN_HOST`. |
| `PUBLIC_PORT`, `ADMIN_PORT` | `8080`, `8081` | Ports opened on this computer. Not used in production. |
| `COOKIE_SECURE` | `true` (`.env.example` sets `false` for local use) | Sends session cookies over HTTPS only. Production forces `true`. |
| `DEMO_MODE` | `false` | Loads marked fictitious leads. Production forces `false`. |
| `PUBLIC_HOST`, `ADMIN_HOST` | none | The two host names. Required in production. |
| `CERTS_DIR` | `./certs` | Folder holding `public/` and `admin/`, each with `fullchain.pem` and `privkey.pem`. |
| `ACME_DIR` | `./certs/acme` | Folder served for certificate renewal challenges. |
| `SMTP_HOST`, `SMTP_PORT` | none, `587` | Mail server for new-lead alerts. |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | none | Mail account. |
| `SMTP_AUTH`, `SMTP_STARTTLS` | `true`, `true` | Mail server options. |
| `MAIL_FROM` | none | Sender address. Recipients are set in the dashboard. |
| `META_CAPI_TOKEN` | none | Meta Conversions API token. The Pixel id is set in the dashboard. |
| `META_TEST_EVENT_CODE` | none | Sends Meta events to the "Test events" screen. Leave empty in production. |
| `DATABASE_URL` | the `db` container | JDBC address of a managed PostgreSQL. |
| `DATABASE_NAME`, `DATABASE_USERNAME` | `xtrabbf`, `xtrabbf` | Database and user names. |
| `APP_TIMEZONE` | `Africa/Tunis` | Time zone for days, follow-ups and e-mails. |
| `SESSION_TIMEOUT` | `60m` | Signs out after this long without activity. |
| `LEAD_RATE_PER_MINUTE`, `LEAD_RATE_PER_DAY` | `5`, `30` | Accepted form submissions per IP address. |
| `CONTENT_CACHE_SECONDS` | `30` | How long the website keeps content before asking the API again. |
| `API_DOCS_ENABLED` | `false` | Serves the OpenAPI pages. Production forces `false`. |

Read by the API when it runs outside Compose: `SERVER_PORT` (8080), `DATABASE_POOL_SIZE` (10), `MEDIA_DIR` (`./data/media`), `CORS_ALLOWED_ORIGINS` (extra origins allowed to call the public API, comma separated), `META_GRAPH_VERSION` (`v24.0`). Read by the website: `API_INTERNAL_URL` (`http://localhost:8080`).

Google Analytics, Meta Pixel, Search Console, WhatsApp and contact details are not environment variables: the club enters them in the dashboard, under Réglages.

## Before going live

The site hides whatever the club has not confirmed. The list of what management must provide is in the [deployment guide](documentation/deployment-guide.md#information-the-club-must-provide).
