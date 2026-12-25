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

/* Goals: one is always open */
const goals = $$('[data-goals] > article');
for (const goal of goals) {
  $('button', goal)!.addEventListener('click', () => {
    for (const other of goals) {
      other.classList.toggle('open', other === goal);
      $('button', other)!.setAttribute('aria-expanded', String(other === goal));
    }
  });
}

/* Activities: by family, or by the goal chosen above */
const activities = $('[data-activities]');
if (activities) {
  const rows = $$('[data-activity]', activities);
  const status = $('[data-filter-status]', activities)!;
  const filters = $$<HTMLButtonElement>('[data-filter]', activities);
  const goalBar = $('[data-goal-filter]', activities);
  const show = (keep: (row: HTMLElement) => boolean, pressed: string | null, goal = '') => {
    const apply = () => {
      filters.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.filter === pressed)));
      rows.forEach((r) => (r.hidden = !keep(r)));
      if (goalBar) {
        goalBar.hidden = !goal;
        $('[data-goal-name]', goalBar)!.textContent = goal;
      }
      const visible = rows.filter((r) => !r.hidden).length;
      status.textContent = visible > 1 ? status.dataset.many!.replace('9', String(visible)) : status.dataset.one!;
      $('[data-rail]', activities)?.scrollTo({ left: 0, behavior: 'instant' });
      updateScrollers();
    };
    apply();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      rows.filter((r) => !r.hidden).forEach((r, i) => r.animate({ opacity: [0, 1], translate: ['0 14px', '0 0'] }, { duration: 420, delay: i * 35, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' }));
    }
  };
  const showFamily = (family: string) => show((r) => !family || r.dataset.category === family, family);
  filters.forEach((b) => b.addEventListener('click', () => showFamily(b.dataset.filter!)));
  $('[data-goal-clear]', activities)?.addEventListener('click', () => {
    showFamily('');
    filters[0]?.focus();
  });
  $$('[data-show-goal]').forEach((a) =>
    a.addEventListener('click', () => show((r) => r.dataset.objectives!.split(' ').includes(a.dataset.showGoal!), null, a.dataset.goalName)),
  );
}

/* Rows that slide on a small screen can be reached and moved with the keyboard, only while they do slide */
function updateScrollers() {
  $$('[data-scroller]').forEach((s) => (s.scrollWidth > s.clientWidth + 1 ? (s.tabIndex = 0) : s.removeAttribute('tabindex')));
}
addEventListener('resize', updateScrollers, { passive: true });
updateScrollers();

/* Membership length: the choice is repeated in words and carried into both forms */
const durations = $<HTMLFormElement>('[data-durations]');
durations?.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  const status = $('[data-duration-status]', durations)!;
  status.textContent = status.dataset.chosen!.replace('{duration}', input.dataset.label!);
  $('[data-open-lead]', durations)!.dataset.duration = input.value;
  $$<HTMLSelectElement>('select[name=preferredMembershipDuration]').forEach((s) => (s.value = input.value));
});
durations?.addEventListener('submit', (e) => e.preventDefault());

/* The opening film: full photographs, each with a slow camera move, dissolving into the next */
const reel = $('[data-reel]');
const reelControl = $<HTMLButtonElement>('[data-reel-control]');
if (reel && reelControl) {
  const SHOT = 5200;
  let timer = 0;
  let wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  let visible = true;
  const next = async () => {
    const shots = $$('.shot', reel);
    const current = shots.findIndex((s) => s.classList.contains('on'));
    const coming = shots[(current + 1) % shots.length]!;
    // A shot that has not arrived yet is waited for: the film never fades to an empty frame.
    await $<HTMLImageElement>('img', coming)!.decode().catch(() => {});
    if (!wanted || !visible) return;
    shots.forEach((s, i) => s.classList.toggle('was', i === current));
    shots[current]!.classList.remove('on');
    coming.classList.add('on');
    timer = window.setTimeout(next, SHOT);
  };
  const apply = () => {
    clearTimeout(timer);
    const running = wanted && visible && !document.hidden;
    reel.classList.toggle('paused', !running);
    reelControl.classList.toggle('playing', wanted);
    reelControl.setAttribute('aria-label', (wanted ? reelControl.dataset.pause : reelControl.dataset.play)!);
    if (!running) return;
    const rest = $<HTMLTemplateElement>('template', reel);
    if (rest) {
      rest.replaceWith(rest.content);
      $$<HTMLImageElement>('img', reel).forEach((img) => (img.loading = 'eager'));
    }
    reel.classList.add('moving');
    timer = window.setTimeout(next, SHOT);
  };
  reelControl.addEventListener('click', () => {
    wanted = !wanted;
    apply();
  });
  document.addEventListener('visibilitychange', apply);
  const start = () => {
    reelControl.hidden = false;
    new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting;
      apply();
    }).observe(reel);
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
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
