// The owner's dashboard for the static demo: same page as the server's, fed by this browser's own test entries.
import { adminPage } from '../lib/admin.mjs';
import { toCsv } from '../lib/lead.mjs';
import { all, write, SPOTS } from './demo-store.js';

function render() {
  const page = new DOMParser().parseFromString(adminPage(all(), SPOTS), 'text/html');
  page.querySelectorAll('script').forEach((s) => s.remove());
  const note = page.createElement('p');
  note.className = 'demo';
  note.innerHTML = 'Démonstration : seules les préinscriptions faites sur cet appareil apparaissent ici. <a href="./">Retour au site</a>';
  page.body.prepend(note);
  document.body.replaceChildren(...page.body.childNodes);
}
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const id = Number(data.get('id'));
  if (e.submitter?.value === 'supprimer') {
    if (!confirm('Supprimer définitivement cette préinscription ?')) return;
    write(all().filter((r) => r.id !== id));
  } else write(all().map((r) => (r.id === id ? { ...r, status: data.get('status') } : r)));
  render();
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('a[href$="export.csv"]')) return;
  e.preventDefault();
  Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([toCsv(all())], { type: 'text/csv' })), download: 'preinscriptions.csv' }).click();
});
render();
