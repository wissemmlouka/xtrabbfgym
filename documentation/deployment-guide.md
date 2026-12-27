# Deployment

One Linux server with Docker is enough (2 CPU, 4 GB of memory is comfortable). Kubernetes is not needed.

## Information the club must provide

The website hides anything that is missing or unconfirmed. Values taken from the previous site must be **confirmed by management** under Réglages before they appear.

| Information | State | Where |
| --- | --- | --- |
| Phone, WhatsApp | +216 55 755 093, from the previous site | Réglages |
| E-mail, opening hours, Instagram | From the previous site | Réglages |
| Opening date | Unknown | Réglages |
| Launch offer | The brief asks for "Recevoir l'offre de lancement". Management must confirm that an offer will exist, or change the button | Réglages |
| Prices, benefits, conditions | Unknown. Four unpublished plans are ready | Contenu, Abonnements |
| Activities really offered in La Marsa | Eight unpublished drafts, from the brand's other club | Contenu, Activités |
| Coaches, timetable, testimonials | None | Contenu |
| Photographs of the club | Pictures are illustrations and say so ([assets-sources.md](assets-sources.md)) | Contenu, Galerie, and Réglages |
| Agreement to reuse the club's logo and films | They come from its current website | Ask the owner |
| Company name, legal identifier, host | Unknown, needed for the legal notice | Réglages |
| Privacy notice wording and retention period (24 months for now) | To be approved by the business, with a lawyer. Check the duties set by Tunisian data protection law, including any declaration to the authority (INPDP) | Réglages, and `src/i18n/fr.ts` |
| Vector logo | The header uses lettering | `src/components/Logo.astro` |

## Presentation on Vercel

Vercel can host the public website alone: no dashboard, no API, no database. Built there, the site takes its content from `apps/public-website/src/content/snapshot.json`, its form says that it sends nothing, and search engines are asked to stay away.

1. Import the repository, then choose **public-website**. The root directory is `apps/public-website` and the preset is Astro. No environment variable is needed.
2. Vercel publishes the branch `main`, which holds the first version and no `apps` folder. In **Settings, Environments, Production, Branch Tracking**, enter `premium-platform`.
3. In **Deployments, Create Deployment**, enter `premium-platform`. Later pushes to that branch are published on their own.

After a change of content in the demonstration, run `npm run content` in `apps/public-website` while the platform runs, and commit the file.

The free Hobby plan is for personal, non-commercial use. The club's real site needs a paid plan or another host, and `API_INTERNAL_URL` set to the address of the API. The form also needs `/api/public` to be forwarded to that API, which is not set up.

## Install

1. Point two names at the server, for example `www.` and `admin.` of the club's domain. Open ports 80 and 443 only.
2. Copy the project to the server, then `cp .env.example .env` and `chmod 600 .env`.
3. Fill in `DATABASE_PASSWORD` (`openssl rand -base64 32 | tr -d '/+='`), the first administrator, `PUBLIC_HOST` and `ADMIN_HOST`. Delete the `COOKIE_SECURE` and `DEMO_MODE` lines.
4. Get the certificates (next section).
5. Start:

```bash
docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --build
```

6. Sign in on the dashboard host, replace the password, then remove `BOOTSTRAP_ADMIN_*` from `.env`.
7. Work through the table above.

To avoid repeating both files, add `COMPOSE_FILE=docker-compose.yml:docker-compose.production.yml` to `.env`.

The production file turns on secure cookies and JSON logs, turns off demonstration data and the API documentation, and publishes only the gateway. PostgreSQL has no open port.

## Certificates

The gateway expects `certs/public/` and `certs/admin/`, each with `fullchain.pem` and `privkey.pem`. With Let's Encrypt, before the first start:

```bash
sudo certbot certonly --standalone -d www.example.tn
sudo certbot certonly --standalone -d admin.example.tn
mkdir -p certs/public certs/admin certs/acme
sudo cp -L /etc/letsencrypt/live/www.example.tn/{fullchain,privkey}.pem certs/public/
sudo cp -L /etc/letsencrypt/live/admin.example.tn/{fullchain,privkey}.pem certs/admin/
```

For renewals, switch certbot to `--webroot -w <project>/certs/acme`, repeat the copies in a deploy hook, and finish the hook with `docker compose exec gateway nginx -s reload`. Certificates from another provider work the same way.

## Behind Cloudflare or another proxy

The API limits submissions per visitor address. If another proxy stands in front of nginx, add its address ranges to nginx with `set_real_ip_from` and `real_ip_header`. Otherwise all visitors share one limit.

## Managed PostgreSQL

Set `DATABASE_URL=jdbc:postgresql://host:5432/name?sslmode=require`, with `DATABASE_USERNAME` and `DATABASE_PASSWORD`. The user must be allowed to create the `pg_trgm` extension, and access should be restricted to the server's address. The `db` container still starts but stays unused. Use the provider's backups for the database, and copy the `media` volume separately.

## E-mail, analytics and advertising

All are off until configured, and none has been tested with a real account.

| Service | To activate |
| --- | --- |
| New-lead alerts | `SMTP_*` and `MAIL_FROM` in `.env`, then the recipients under Réglages. Any mail provider with SMTP works. Set SPF and DKIM for the sender's domain |
| Google Analytics 4 | Measurement id under Réglages. Mark `generate_lead` as a key event |
| Meta Pixel | Pixel id under Réglages |
| Meta Conversions API | `META_CAPI_TOKEN` in `.env`. Try it first with `META_TEST_EVENT_CODE`, then empty that value |
| Search Console | Verification code under Réglages, then submit `/sitemap.xml` |

Free tiers exist for each of these at a single club's volume. Check the provider's current terms.

### Google Business Profile

To be created by management, or with their written authorisation, under the exact name and address of the site. Once it is live, paste its public link under Réglages: the site links to it from the footer and names it in its structured data. In the profile, use `https://<site>/?utm_source=google&utm_medium=organic&utm_campaign=business-profile` as the website, so that its leads are counted apart.

## Backups

`./infrastructure/backup.sh` writes the database and the photographs to `backups/`, and removes copies older than 30 days. Schedule it every night and copy the folder to another machine.

To restore:

```bash
docker compose stop backend
docker compose exec -T db sh -c 'pg_restore --clean --if-exists --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backups/<date>/database.dump
docker compose start backend
docker compose exec -T backend tar -C /data -xf - < backups/<date>/media.tar
```

Try a restore on another machine before opening, and from time to time afterwards. After restoring, apply the retention rule again: anonymised leads may have come back.

## Watching it

- `docker compose ps` shows the health of each service. They restart on their own.
- `docker compose logs -f backend` shows the API. In production each line is JSON (ECS), ready for a log collector. Logs contain lead identifiers, never names or phone numbers.
- Point an uptime monitor at `https://<site>/healthz`.
- Set an alert on log lines with level `ERROR`. "Giving up on" means that an e-mail or a Meta event could not be delivered after 8 attempts. The lead itself is safe. No paid error-tracking service is included.

Limit the size of Docker's logs in `/etc/docker/daemon.json`:

```json
{ "log-driver": "json-file", "log-opts": { "max-size": "20m", "max-file": "5" } }
```

## Update

```bash
./infrastructure/backup.sh
git pull
docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --build
```

New migrations run on their own. There is a short interruption while the API restarts: the website stays online with its last known content, but the form asks visitors to try again. To go back, check out the previous version. If a migration ran in between, restore the backup as well.

Run a single API container: the submission and sign-in limits are kept in its memory.

## Nobody can sign in any more

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

```sql
create extension if not exists pgcrypto;
update users set password_hash = crypt('A temporary password', gen_salt('bf', 12)), must_change_password = true
where lower(email) = 'someone@example.tn';
```

## Versions to follow

Spring Boot 3.5 is the last 3.x line and no longer receives free security updates. Move to Spring Boot 4 in the first months. The tests cover the risky parts of that change.
