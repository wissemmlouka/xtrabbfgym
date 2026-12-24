import { initLeadForm } from './lead-form';
import { initTracking, rememberOrigin, track, type TrackEvent } from './tracking';

const $ = <T extends HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

const origin = rememberOrigin(new URL(location.href), document.referrer);
initTracking();
$$('[data-lead]').forEach((root) => initLeadForm(root, origin));
$$('a[data-track]').forEach((a) => a.addEventListener('click', () => track(a.dataset.track as TrackEvent)));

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
    if (a.dataset.objective) (form.elements.namedItem('fitnessObjective') as HTMLSelectElement).value = a.dataset.objective;
    leadDialog.showModal();
    leadDialog.scrollTop = 0;
    if (matchMedia('(hover: hover)').matches) (form.elements.namedItem('fullName') as HTMLInputElement).focus();
  }),
);

/* Goals: the strip under the pointer, or holding the focus, opens */
const strips = $$('[data-strips] > article');
for (const strip of strips) {
  const open = () => strips.forEach((s) => s.classList.toggle('open', s === strip));
  strip.addEventListener('pointerenter', open);
  strip.addEventListener('focusin', open);
}

/* Activities: filters, and arrows for the row of pictures */
const activities = $('[data-activities]');
if (activities) {
  const rows = $$('[data-activity]', activities);
  const rail = $('[data-rail]', activities);
  const status = $('[data-filter-status]', activities)!;
  const arrows = $$<HTMLButtonElement>('[data-rail-step]', activities);
  const updateArrows = () => {
    if (!rail) return;
    const [back, forward] = arrows;
    const position = Math.abs(rail.scrollLeft);
    back!.disabled = position < 8;
    forward!.disabled = position > rail.scrollWidth - rail.clientWidth - 8;
  };
  const filters = $$<HTMLButtonElement>('[data-filter]', activities);
  filters.forEach((b) =>
    b.addEventListener('click', () => {
      filters.forEach((f) => f.setAttribute('aria-pressed', String(f === b)));
      rows.forEach((r) => (r.hidden = Boolean(b.dataset.filter) && r.dataset.category !== b.dataset.filter));
      const visible = rows.filter((r) => !r.hidden).length;
      status.textContent = visible > 1 ? status.dataset.many!.replace('9', String(visible)) : status.dataset.one!;
      rail?.scrollTo({ left: 0, behavior: 'instant' });
      updateArrows();
    }),
  );
  arrows.forEach((b) =>
    b.addEventListener('click', () => {
      const direction = Number(b.dataset.railStep) * (document.documentElement.dir === 'rtl' ? -1 : 1);
      rail!.scrollBy({ left: direction * rail!.clientWidth * 0.75, behavior: 'smooth' });
    }),
  );
  rail?.addEventListener('scroll', updateArrows, { passive: true });
  updateArrows();
}

/* The club's films: short silent loops, fetched when they come near the screen and stopped when they leave it */
const films = $$<HTMLButtonElement>('button[data-video]');
const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
const onRequest = matchMedia('(prefers-reduced-motion: reduce)').matches || connection?.saveData === true;
const setPlaying = (button: HTMLButtonElement, playing: boolean) => {
  button.classList.toggle('playing', playing);
  button.setAttribute('aria-label', (playing ? button.dataset.pause : button.dataset.play)!);
};
function filmOf(button: HTMLButtonElement) {
  const existing = $<HTMLVideoElement>('video', button);
  if (existing) return existing;
  const poster = $<HTMLImageElement>('img', button)!;
  const video = document.createElement('video');
  Object.assign(video, { src: button.dataset.video!, poster: poster.src, muted: true, loop: true, playsInline: true });
  video.addEventListener('playing', () => setPlaying(button, true));
  video.addEventListener('pause', () => setPlaying(button, false));
  poster.after(video);
  return video;
}
const play = (button: HTMLButtonElement) => filmOf(button).play().catch(() => setPlaying(button, false));
const near = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      const button = target as HTMLButtonElement;
      if (!isIntersecting) $<HTMLVideoElement>('video', button)?.pause();
      else if (!onRequest && !button.dataset.stopped) play(button);
    }
  },
  { rootMargin: '250px 0px' },
);
films.forEach((button) => {
  near.observe(button);
  button.addEventListener('click', () => {
    const video = filmOf(button);
    // A film stopped by hand stays stopped when it comes back on screen.
    if (video.paused) {
      delete button.dataset.stopped;
      play(button);
    } else {
      button.dataset.stopped = 'true';
      video.pause();
    }
  });
});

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
  const box = $('[data-map]')!;
  const frame = document.createElement('iframe');
  frame.src = box.dataset.map!;
  frame.title = box.dataset.title!;
  frame.referrerPolicy = 'no-referrer-when-downgrade';
  box.hidden = false;
  box.replaceChildren(frame);
  (e.currentTarget as HTMLElement).hidden = true;
  $('[data-map-notice]')!.hidden = true;
  frame.focus();
});

/* What is on screen: navigation state, quick actions, memberships seen */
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
