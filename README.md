# XTRA BBF Premium, La Marsa

Site de préouverture qui transforme les visiteurs en préinscrits, avec un tableau de bord pour les recontacter sur WhatsApp.

## Démarrer

Il faut Node.js 24 ou plus récent.

```bash
npm install
cp .env.example .env    # puis choisir ADMIN_PASSWORD
npm run dev             # http://localhost:4173
npm test
```

Le tableau de bord est sur `/admin` (nom d'utilisateur libre, mot de passe `ADMIN_PASSWORD`).

## Maquette ou site officiel

`SITE_MODE=demo` (par défaut) affiche un bandeau « Maquette » et demande à Google de ne pas indexer le site.

Pour la mise en ligne, une fois le contenu validé par le club :

| Variable | Valeur |
| --- | --- |
| `SITE_MODE` | `live` |
| `SITE_URL` | l'adresse publique en https, utilisée par Google et les aperçus WhatsApp |
| `ADMIN_PASSWORD` | un mot de passe long et unique |
| `FOUNDER_SPOTS` | le nombre de places fondateur décidé par le club |
| `DB_FILE` | un chemin sur un disque persistant, par exemple `/data/leads.db` |
| `TRUST_PROXY` | `1` derrière Render, Railway, Nginx ou Cloudflare |

L'hébergement doit offrir un processus Node et un disque persistant. Un hébergement statique (GitHub Pages) ne peut pas enregistrer les préinscriptions. Pensez à sauvegarder le fichier `DB_FILE`.

```bash
docker build -t xtra-bbf .
docker run -p 4173:4173 -v xtra-data:/data --env-file .env -e DB_FILE=/data/leads.db xtra-bbf
```

## À valider par le club avant la mise en ligne

- L'offre fondateur : nombre de places, tarif conservé, visite avant l'ouverture. C'est une proposition.
- La promesse d'envoyer la date et les tarifs aux préinscrits avant leur publication.
- Les droits sur le logo et les visuels, et leurs versions haute définition (ceux du dépôt font 567 px de large au plus).
- La note Google (4,6 sur 5) et les 28 300 abonnés, relevés sur xtrabffgym.com le 22 décembre 2026.
- La page de confidentialité.

## Organisation

- `src/` : la page, les styles, la barre en 3D (`scene.js`) et le parcours (`main.js`)
- `server.mjs`, `lib/` : serveur, préinscriptions (SQLite), tableau de bord. Aucune dépendance à l'exécution.
- `public/` : images, polices (Anybody et Hanken Grotesk, licence OFL), page de confidentialité

## Démonstration sur GitHub Pages

`npm run build:pages` prépare dans `dist-pages/` une version statique, publiée sur la branche `gh-pages`. GitHub Pages n'exécute pas de serveur : les préinscriptions restent dans le navigateur du visiteur et rien n'est envoyé au club. Pour recevoir de vraies préinscriptions, il faut héberger `server.mjs`.
