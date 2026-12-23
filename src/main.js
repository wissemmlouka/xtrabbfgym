import * as demo from './demo-store.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollMode = reduced ? 'auto' : 'smooth';
const form = $('#inscription');
const steps = $$('fieldset', form);
const WHATSAPP = '21655755093';

root.classList.remove('no-js');
$('#weight').hidden = false;

/* The barbell loads once the page is usable. Without WebGL the form works the same. */
let barbell = null;
const plates = ['XTRA'];
const ready = (async () => {
  try {
    await new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
    const [{ createBarbell }] = await Promise.all([import('./scene.js'), document.fonts.load('800 100px Anybody')]);
    barbell = createBarbell($('#stage'), { reduced });
    plates.forEach((label, i) => barbell.setPlate(i, label, i === 3));
    barbell.lightsOn();
    root.classList.add('has-3d');
  } catch {
    root.classList.add('no-3d');
  }
})();

function setPlate(i, label) {
  plates[i] = label;
  showWeight();
  return barbell?.setPlate(i, label, i === 3);
}
function removeFrom(i) {
  plates.length = Math.min(plates.length, i);
  showWeight();
  barbell?.removeFrom(i);
}

let shown = 60;
function showWeight() {
  const to = 20 + plates.length * 40; // a 20 kg bar, plus a pair of 20 kg plates per answer
  const from = shown;
  shown = to;
  if (reduced || from === to) { $('#kg').textContent = to; return; }
  const t0 = performance.now();
  requestAnimationFrame(function run(now) {
    const k = Math.min(1, Math.max(0, (now - t0) / 450));
    if (shown !== to) return;
    $('#kg').textContent = Math.round(from + (to - from) * k);
    if (k < 1) requestAnimationFrame(run);
  });
}

function go(n, focus = true) {
  steps.forEach((f, i) => { f.hidden = i + 1 !== n; });
  root.classList.toggle('engaged', n > 1); // on phones, answers matter more than the intro once someone has started
  if (focus) $('legend', steps[n - 1]).focus({ preventScroll: true });
}
go(1, false);

function select(input) {
  setPlate(Number(input.closest('fieldset').dataset.step), input.dataset.plate);
  if (input.name === 'goal') filter(input.value);
}
const advance = (el) => go(Number(el.closest('fieldset').dataset.step) + 1);

/* A tap answers and moves on. With the keyboard or a screen reader, moving between
   options must not jump ahead, so those get a button to continue. */
$$('.choices label', form).forEach((label) => label.addEventListener('click', (e) => {
  if (!e.detail || e.target.matches('input')) return;
  e.preventDefault();
  const input = $('input', label);
  input.checked = true;
  select(input);
  advance(input);
}));
form.addEventListener('change', (e) => {
  if (e.target.type !== 'radio') return;
  select(e.target);
  $('.next', e.target.closest('fieldset')).hidden = false;
});
form.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.type !== 'radio') return;
  e.preventDefault();
  if (!e.target.checked) { e.target.checked = true; select(e.target); }
  advance(e.target);
});
$$('.next', form).forEach((b) => b.addEventListener('click', () => advance(b)));
$$('.back', form).forEach((b) => b.addEventListener('click', () => {
  const previous = Number(b.closest('fieldset').dataset.step) - 1;
  removeFrom(previous);
  go(previous);
}));

function showErrors(errors) {
  let first;
  for (const name of ['name', 'phone', 'consent']) {
    const field = $('#' + name);
    $(`#${name}-error`).textContent = errors[name] || '';
    if (errors[name]) { field.setAttribute('aria-invalid', 'true'); first ??= field; }
    else field.removeAttribute('aria-invalid');
  }
  first?.focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (steps[2].hidden) return;
  const data = Object.fromEntries(new FormData(form));
  const button = $('[type=submit]', form);
  const problem = $('#form-error');
  problem.textContent = '';
  button.disabled = true;
  button.textContent = 'Envoi en cours';
  try {
    const res = STATIC_DEMO ? demo.submit(data) : await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const out = await res.json();
    if (res.status === 422) return showErrors(out.errors);
    if (!res.ok) throw new Error(out.error);
    showErrors({});
    finish(data.name.trim(), out);
  } catch {
    // Never lose a lead: hand over the same details through WhatsApp.
    const text = `Bonjour, je souhaite me préinscrire à XTRA BBF Premium La Marsa. Prénom : ${data.name}. Numéro : ${data.phone}.`;
    problem.innerHTML = 'L’envoi n’a pas abouti. Réessayez, ou <a target="_blank" rel="noopener">envoyez votre préinscription sur WhatsApp</a>.';
    $('a', problem).href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  } finally {
    button.disabled = false;
    button.textContent = 'Me préinscrire';
  }
});

async function finish(name, { phone, spots }) {
  const first = name.split(' ')[0].slice(0, 12);
  form.hidden = true;
  $('#done').hidden = false;
  $('#dock').remove();
  $('#done-text').textContent = `Merci ${first}, votre préinscription est enregistrée. Le club vous écrira au ${phone ? phone.replace(/^(\+216)(\d\d)(\d{3})(\d{3})$/, '$1\u00a0$2\u00a0$3\u00a0$4') : 'numéro indiqué'} dès que la date et les tarifs sont fixés.`;
  if (STATIC_DEMO) {
    $('#done-text').textContent = `Merci ${first}. Ceci est une démonstration : votre préinscription est restée sur cet appareil, rien n’a été envoyé au club.`;
    const link = Object.assign(document.createElement('a'), { href: 'admin.html', className: 'btn btn-line', textContent: 'Voir le tableau de bord' });
    $('#done .actions a').replaceWith(link);
  }
  $('#done-title').focus({ preventScroll: true });
  $('#accueil').scrollIntoView({ behavior: scrollMode });
  if (spots !== undefined) $('#spots').textContent = spots;
  await ready;
  await setPlate(3, first.toUpperCase());
  barbell?.raise();
}

$('#share').addEventListener('click', async () => {
  const text = 'Ma barre est prête pour l’ouverture de XTRA BBF Premium à La Marsa.';
  const url = new URL('./', location.href).href;
  const file = barbell && await storyImage();
  try {
    if (file && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text: `${text} ${url}` });
    if (navigator.share) return await navigator.share({ text, url });
  } catch (err) {
    if (err.name === 'AbortError') return;
  }
  if (!file) return void open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }).click();
  $('#share').textContent = 'Image enregistrée';
});

async function storyImage() {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1920;
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, 1920);
  bg.addColorStop(0, '#4a4139');
  bg.addColorStop(0.5, '#2a2521');
  bg.addColorStop(1, '#241f1b');
  x.fillStyle = bg;
  x.fillRect(0, 0, 1080, 1920);
  const shot = barbell.still(1080, 1150);
  const sx = shot.getContext('2d');
  const fade = sx.createLinearGradient(0, 0, 0, 1150);
  [[0, 0], [0.2, 1], [0.7, 1], [1, 0]].forEach(([at, alpha]) => fade.addColorStop(at, `rgba(0,0,0,${alpha})`));
  sx.globalCompositeOperation = 'destination-in';
  sx.fillStyle = fade;
  sx.fillRect(0, 0, 1080, 1150);
  x.drawImage(shot, 0, 440);
  await Promise.all([document.fonts.load('800 100px Anybody'), document.fonts.load('600 44px "Hanken Grotesk"')]);
  x.fillStyle = '#fff';
  x.font = '800 104px Anybody';
  x.fillText('Je serai là', 80, 260);
  x.fillText('le premier jour.', 80, 376);
  x.font = '600 44px "Hanken Grotesk"';
  x.fillText('XTRA BBF Premium, La Marsa', 80, 1720);
  x.fillStyle = '#ffcb6b';
  x.fillText((location.host + location.pathname).replace(/\/(index\.html)?$/, ''), 80, 1784);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  return new File([blob], 'ma-barre-xtra-bbf.jpg', { type: 'image/jpeg' });
}

/* Disciplines: the goal chosen in the hero carries over here. */
function filter(goal) {
  $$('.filters button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.goal === goal)));
  const items = $$('.move-list li');
  items.forEach((li) => li.classList.toggle('off', Boolean(goal) && !li.dataset.goals.split(' ').includes(goal)));
  $('#filter-status').textContent = `${items.filter((li) => !li.classList.contains('off')).length} disciplines correspondent.`;
}
$$('.filters button').forEach((b) => b.addEventListener('click', () => filter(b.dataset.goal)));

/* Every call to action leads to the question the visitor is on. */
$$('a[href="#inscription"]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (form.hidden) {
    $('#accueil').scrollIntoView({ behavior: scrollMode });
    return $('#done-title').focus({ preventScroll: true });
  }
  form.scrollIntoView({ behavior: scrollMode, block: 'center' });
  $('legend', steps.find((f) => !f.hidden)).focus({ preventScroll: true });
}));

new IntersectionObserver(([e]) => { const d = $('#dock'); if (d) d.hidden = e.isIntersecting; }).observe($('.hero'));

if (STATIC_DEMO) $('#spots').textContent = demo.spotsLeft();
