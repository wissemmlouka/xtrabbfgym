#!/bin/sh
# Saves the database and the uploaded photographs to ./backups. Run from the repository root, for example every night:
#   0 3 * * *  cd /srv/xtra-bbf && ./infrastructure/backup.sh
# Copy the backups to another machine: a backup on the same disk does not survive the disk.
set -eu
umask 077
dir="backups/$(date +%Y-%m-%d_%H%M%S)"
mkdir -p "$dir"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "$dir/database.dump"
docker compose exec -T backend tar -C /data -cf - media > "$dir/media.tar"
# Personal data is not kept longer than needed: backups older than 30 days are deleted.
find backups -mindepth 1 -maxdepth 1 -type d -mtime +30 -exec rm -rf {} +
echo "Saved to $dir"
