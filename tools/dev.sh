#!/bin/sh
# Starts everything for development, with reloading on change. Stop with Ctrl+C.
#   ./tools/dev.sh          then open http://localhost:4321 (site) and http://localhost:4200 (dashboard)
# Needs Docker, Java 21, Maven, Node 22.12 or later, and a .env file (see README.md).
set -eu
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "Copy .env.example to .env and fill in the required values first." >&2; exit 1; }

docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --wait db mailpit

# Reads one value from .env without letting the shell interpret it.
value() { sed -n "s/^$1=//p" .env | tail -n 1; }

for app in public-website admin-dashboard; do
  [ -d "apps/$app/node_modules" ] || (cd "apps/$app" && npm ci)
done

trap 'trap - INT TERM EXIT; kill 0' INT TERM EXIT
(
  export DATABASE_URL="jdbc:postgresql://localhost:${DATABASE_PORT:-5432}/$(value DATABASE_NAME)"
  for name in DATABASE_USERNAME DATABASE_PASSWORD BOOTSTRAP_ADMIN_EMAIL BOOTSTRAP_ADMIN_PASSWORD DEMO_MODE; do
    export "$name=$(value "$name")"
  done
  # E-mails go to http://localhost:8025, the API documentation is on http://localhost:8080/swagger-ui.html
  export COOKIE_SECURE=false API_DOCS_ENABLED=true
  export SMTP_HOST=localhost SMTP_PORT=1025 SMTP_AUTH=false SMTP_STARTTLS=false MAIL_FROM=site@xtrabbf.local
  cd backend && exec mvn -q spring-boot:run
) &
(cd apps/public-website && API_INTERNAL_URL=http://localhost:8080 exec npm run dev) &
(cd apps/admin-dashboard && exec npm start) &
wait
