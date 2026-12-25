import { cookie, hasConsent, track, type Origin } from './tracking';

type Errors = Record<string, string>;

/** Eight digits is a Tunisian number; anything else needs its country code. The API has the final say. */
export function looksLikePhone(value: string): boolean {
  const v = value.replace(/[\s().-]/g, '');
  return /^[2-9]\d{7}$/.test(v) || /^(\+|00)[1-9]\d{7,14}$/.test(v);
}

export function validate(data: FormData, messages: Errors): Errors {
  const errors: Errors = {};
  if (String(data.get('fullName') ?? '').trim().length < 2) errors.fullName = messages.fullName!;
  if (!looksLikePhone(String(data.get('phoneNumber') ?? ''))) errors.phoneNumber = messages.phoneNumber!;
  if (!data.get('consent')) errors.consent = messages.consent!;
  return errors;
}

export function initLeadForm(root: HTMLElement, origin: Origin) {
  const form = root.querySelector<HTMLFormElement>('[data-lead-form]')!;
  const done = root.querySelector<HTMLElement>('[data-lead-done]')!;
  const button = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const label = button.textContent!;
  const messages = JSON.parse(form.dataset.errors!) as Errors;
  // One key per filled form: if the answer gets lost and the visitor presses again, the API recognises the request.
  let submissionId = crypto.randomUUID();
  let sending = false;
  let touched = false;

  form.addEventListener('input', (e) => {
    if (!touched) {
      touched = true;
      track('lead_form_start');
    }
    const name = (e.target as HTMLInputElement).name;
    if (name) show(form, name, '');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    const data = new FormData(form);
    const errors = validate(data, messages);
    for (const name of ['fullName', 'phoneNumber', 'consent', 'form']) show(form, name, errors[name] ?? '');
    if (Object.keys(errors).length) {
      focusFirst(form);
      return;
    }
    // The exported preview has no API behind it: the last screen says that nothing was sent.
    if (form.dataset.preview) {
      fillSample(data);
      finish(form.dataset.preview);
      return;
    }
    sending = true;
    button.setAttribute('aria-disabled', 'true');
    button.textContent = form.dataset.sending!;
    try {
      const text = (name: string) => String(data.get(name) ?? '').trim() || null;
      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId,
          fullName: text('fullName'),
          phoneNumber: text('phoneNumber'),
          fitnessObjective: text('fitnessObjective'),
          preferredMembershipDuration: text('preferredMembershipDuration'),
          message: text('message'),
          website: text('website'),
          consent: true,
          consentVersion: form.dataset.consentVersion,
          requestType: form.dataset.requestType,
          marketingConsent: hasConsent(),
          origin: { ...origin, ...(hasConsent() ? { fbp: cookie('_fbp'), fbc: cookie('_fbc') } : {}) },
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (response.status === 201) {
        const saved = (await response.json()) as { firstName: string };
        // Only now is the lead in the database, so only now does it count as a conversion.
        track('generate_lead', { request_type: form.dataset.requestType! }, submissionId);
        if (form.dataset.requestType === 'VISIT') track('book_visit');
        submissionId = crypto.randomUUID();
        finish(done.querySelector<HTMLElement>('[data-title]')!.dataset.title!.replace('{name}', saved.firstName));
        return;
      }
      const problem = (await response.json().catch(() => ({}))) as { detail?: string; errors?: Errors };
      const fields = problem.errors ?? {};
      let placed = false;
      for (const [name, message] of Object.entries(fields)) placed = show(form, name, message) || placed;
      if (!placed) show(form, 'form', response.status < 500 ? (problem.detail ?? messages.server!) : messages.server!);
      focusFirst(form);
    } catch {
      show(form, 'form', messages.network!);
    } finally {
      sending = false;
      button.removeAttribute('aria-disabled');
      button.textContent = label;
    }
  });

  root.querySelector('[data-restart]')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector<HTMLInputElement>('[name=fullName]')?.focus();
  });

  /** Shows what the confirmation will look like, from what is on screen. Nothing leaves the page. */
  function fillSample(data: FormData) {
    const title = done.querySelector<HTMLElement>('[data-sample-title]');
    const list = done.querySelector<HTMLElement>('[data-sample]');
    if (!title || !list) return;
    title.textContent = title.dataset.sampleTitle!.replace('{name}', String(data.get('fullName')).trim().split(/\s+/)[0]!);
    const option = (name: string) => form.querySelector<HTMLSelectElement>(`select[name=${name}]`)?.selectedOptions[0];
    const rows: [string, string | undefined][] = [
      [list.dataset.phone!, String(data.get('phoneNumber')).trim()],
      [list.dataset.objective!, option('fitnessObjective')?.value && option('fitnessObjective')!.text],
      [list.dataset.duration!, option('preferredMembershipDuration')?.value && option('preferredMembershipDuration')!.text],
    ];
    list.replaceChildren(
      ...rows.flatMap(([term, value]) => {
        if (!value) return [];
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = `${term} : `;
        dd.textContent = value;
        row.append(dt, dd);
        return [row];
      }),
    );
  }

  function finish(heading: string) {
    done.querySelector<HTMLElement>('[data-title]')!.textContent = heading;
    form.hidden = true;
    form.reset();
    done.hidden = false;
    done.focus();
  }
}

function show(form: HTMLElement, name: string, message: string): boolean {
  const slot = form.querySelector<HTMLElement>(`[data-error="${CSS.escape(name)}"]`);
  if (!slot) return false;
  slot.textContent = message;
  const field = form.querySelector(`[name="${CSS.escape(name)}"]`);
  if (message) field?.setAttribute('aria-invalid', 'true');
  else field?.removeAttribute('aria-invalid');
  return true;
}

function focusFirst(form: HTMLElement) {
  form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
}
