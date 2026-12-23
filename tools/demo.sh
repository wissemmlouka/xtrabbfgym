#!/bin/sh
# Starts the whole platform with fictitious leads, for a demonstration. Needs only Docker.
# Settings are created in .env.demo on the first run. In GitHub Codespaces, addresses are set for you.
set -eu
cd "$(dirname "$0")/.."

if [ -n "${CODESPACE_NAME:-}" ]; then
  domain="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  SITE_URL="https://$CODESPACE_NAME-8080.$domain"
  ADMIN_URL="https://$CODESPACE_NAME-8081.$domain"
  export SITE_URL ADMIN_URL
fi

if [ ! -f .env.demo ]; then
  (
    umask 077
    cat > .env.demo <<SETTINGS
DATABASE_PASSWORD=$(openssl rand -hex 24)
BOOTSTRAP_ADMIN_EMAIL=demo@xtrabbf.local
BOOTSTRAP_ADMIN_PASSWORD=Marsa-$(openssl rand -hex 6)
COOKIE_SECURE=false
DEMO_MODE=true
SETTINGS
  )
fi

docker compose -p xtra-bbf-demo --env-file .env.demo up -d --build --wait

echo
echo "Website    ${SITE_URL:-http://localhost:8080}"
echo "Dashboard  ${ADMIN_URL:-http://localhost:8081}"
[ -n "${CI:-}" ] || sed -n 's/^BOOTSTRAP_ADMIN_EMAIL=/E-mail     /p; s/^BOOTSTRAP_ADMIN_PASSWORD=/Password   /p' .env.demo
