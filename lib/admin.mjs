import { GOALS, PLANS, STATUSES } from './leads.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Tunis' });

const breakdown = (title, labels, rows, key) => {
  const max = Math.max(1, ...Object.keys(labels).map((k) => rows.filter((r) => r[key] === k).length));
  return `<section><h2>${title}</h2><table class="bars">${Object.entries(labels).map(([k, label]) => {
    const n = rows.filter((r) => r[key] === k).length;
    return `<tr><th scope="row">${label}</th><td><span style="width:${(n / max) * 100}%"></span></td><td>${n}</td></tr>`;
  }).join('')}</table></section>`;
};

const row = (r) => {
  const text = `Bonjour ${r.name}, ici XTRA BBF Premium La Marsa. Merci pour votre préinscription !`;
  return `<tr>
    <td><strong>${esc(r.name)}</strong><br><small>${esc(day.format(new Date(r.created_at)))}</small></td>
    <td><a href="https://wa.me/${esc(r.phone.slice(1))}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">${esc(r.phone)}</a></td>
    <td>${esc(GOALS[r.goal] || 'Non précisé')}</td>
    <td>${esc(PLANS[r.plan] || 'Non précisée')}</td>
    <td><form method="post" action="/admin/lead"><input type="hidden" name="id" value="${r.id}">
      <select name="status" aria-label="Statut de ${esc(r.name)}">${Object.entries(STATUSES).map(([k, v]) => `<option value="${k}"${k === r.status ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <button>Enregistrer</button>
      <button class="danger" name="action" value="supprimer" aria-label="Supprimer ${esc(r.name)}">Supprimer</button></form></td>
  </tr>`;
};

export function adminPage(rows, spots) {
  const todo = rows.filter((r) => r.status === 'nouveau').length;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Préinscriptions</title><link rel="stylesheet" href="/admin.css"></head><body>
  <header><h1>Préinscriptions</h1><a class="btn" href="/admin/export.csv">Exporter pour Excel</a></header>
  <p class="lead">${rows.length} préinscrit${rows.length > 1 ? 's' : ''}, dont ${todo} à contacter. Places fondateur restantes : ${Math.max(0, spots - rows.length)} sur ${spots}.</p>
  <div class="split">${breakdown('Objectifs', GOALS, rows, 'goal')}${breakdown('Formules demandées', PLANS, rows, 'plan')}</div>
  ${rows.length ? `<div class="scroll"><table class="leads"><thead><tr><th>Nom</th><th>WhatsApp</th><th>Objectif</th><th>Formule</th><th>Suivi</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>` : '<p class="empty">Aucune préinscription pour le moment. Partagez le lien du site sur Instagram pour recevoir les premières.</p>'}
  <script src="/admin.js"></script></body></html>`;
}
