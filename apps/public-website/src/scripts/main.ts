import { initLeadForm } from './lead-form';
import { initTracking, rememberOrigin, track, type TrackEvent } from './tracking';

const $ = <T extends HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

const origin = rememberOrigin(new URL(location.href), document.referrer);
initTracking();
$$('[data-lead]').forEach((root) => initLeadForm(root, origin));
$$('a[data-track]').forEach((a) => a.addEventListener('click', () => track(a.dataset.track as TrackEvent)));

/* The lights only switch on once per visit. */
try {
  if (sessionStorage.getItem('xbbf-lights')) document.documentElement.classList.add('lights-seen');
  sessionStorage.setItem('xbbf-lights', '1');
} catch {
  /* storage blocked: the sequence simply plays again */
}

/* Header becomes solid once it leaves the hero */
const header = $('[data-header]');
if (header?.classList.contains('overlay')) {
  const update = () => header.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', update, { passive: true });
  update();
}

/* Dialogs */
const menu = $<HTMLDialogElement>('#menu');
const leadDialog = $<HTMLDialogElement>('#lead-dialog');
$('[data-open-menu]')?.addEventListener('click', () => menu?.showModal());
$$('[data-close-dialog]').forEach((b) => b.addEventListener('click', () => b.closest('dialog')?.close()));
$$<HTMLDialogElement>('dialog').forEach((d) =>
  d.addEventListener('click', (e) => {
    // A click on the backdrop targets the dialog itself, outside its box.
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  }),
);
$$('a[data-open-lead]').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (!leadDialog || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    menu?.close();
    const form = $<HTMLFormElement>('[data-lead-form]', leadDialog)!;
    const done = $('[data-lead-done]', leadDialog)!;
    form.hidden = false;
    done.hidden = true;
    if (a.dataset.duration) (form.elements.namedItem('preferredMembershipDuration') as HTMLSelectElement).value = a.dataset.duration;
    leadDialog.showModal();
    leadDialog.scrollTop = 0;
    if (matchMedia('(hover: hover)').matches) (form.elements.namedItem('fullName') as HTMLInputElement).focus();
  }),
);

/* Activities: filters, and the picture that follows the row being read */
const activities = $('[data-activities]');
if (activities) {
  const rows = $$('[data-activity]', activities);
  const frames = $$('[data-frame]', activities);
  const status = $('[data-filter-status]', activities)!;
  const activate = (i?: string) => {
    rows.forEach((r) => r.classList.toggle('active', r.dataset.activity === i));
    frames.forEach((f) => f.classList.toggle('active', f.dataset.frame === i));
  };
  rows.forEach((r) => r.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && activate(r.dataset.activity)));
  const filters = $$<HTMLButtonElement>('[data-filter]', activities);
  filters.forEach((b) =>
    b.addEventListener('click', () => {
      filters.forEach((f) => f.setAttribute('aria-pressed', String(f === b)));
      rows.forEach((r) => (r.hidden = Boolean(b.dataset.filter) && r.dataset.category !== b.dataset.filter));
      const visible = rows.filter((r) => !r.hidden);
      activate(visible[0]?.dataset.activity);
      status.textContent = visible.length > 1 ? status.dataset.many!.replace('9', String(visible.length)) : status.dataset.one!;
    }),
  );
}

/* Gallery */
const viewer = $<HTMLDialogElement>('#lightbox');
if (viewer) {
  const slides = $$('[data-slide]', viewer);
  let current = 0;
  const go = (i: number) => {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, k) => (s.hidden = k !== current));
  };
  $$('[data-lightbox]').forEach((b) =>
    b.addEventListener('click', () => {
      go(Number(b.dataset.lightbox));
      viewer.showModal();
    }),
  );
  $$('[data-step]', viewer).forEach((b) => b.addEventListener('click', () => go(current + Number(b.dataset.step))));
  viewer.addEventListener('keydown', (e) => {
    const forward = document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') go(current + (e.key === forward ? 1 : -1));
  });
}

/* Google Maps loads on request only */
$('[data-show-map]')?.addEventListener('click', (e) => {
  const box = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-map]')!;
  const frame = document.createElement('iframe');
  frame.src = box.dataset.map!;
  frame.title = box.dataset.title!;
  frame.referrerPolicy = 'no-referrer-when-downgrade';
  box.replaceChildren(frame);
  frame.focus();
});

/* What is on screen: navigation state, one-time image reveal, quick actions, memberships seen */
const links = $$<HTMLAnchorElement>('[data-nav]');
const quick = $('[data-quick]');
const sections = new IntersectionObserver(
  (entries) => {
    for (const e of entries) if (e.isIntersecting) mark(e.target.id);
  },
  { rootMargin: '-45% 0px -50%' },
);
function mark(id: string) {
  links.forEach((l) => (l.hash === `#${id}` ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
}
$$('[data-section]').forEach((s) => sections.observe(s));

// The hero and the closing form already show these actions: the shortcut steps aside while they are visible.
if (quick) {
  const covering = new Set<Element>();
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? covering.add(e.target) : covering.delete(e.target);
    quick.classList.toggle('away', covering.size > 0);
  });
  $$('.hero .actions, #demande').forEach((el) => watch.observe(el));
}

const plans = $('[data-plans]');
if (plans) {
  const seen = new IntersectionObserver(
    ([e]) => {
      if (!e!.isIntersecting) return;
      track('view_memberships');
      seen.disconnect();
    },
    { threshold: 0.3 },
  );
  seen.observe(plans);
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('reveal-on');
  const reveal = new IntersectionObserver(
    (entries) =>
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        e.target.classList.add('seen');
        reveal.unobserve(e.target);
      }),
    { rootMargin: '0px 0px -12%' },
  );
  $$('[data-reveal]').forEach((p) => reveal.observe(p));
}
