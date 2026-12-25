import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initLeadForm, looksLikePhone } from '../src/scripts/lead-form';
import * as tracking from '../src/scripts/tracking';

const HTML = `
<div data-lead>
  <form data-lead-form novalidate data-request-type="LAUNCH_OFFER" data-consent-version="v1" data-sending="Envoi…"
    data-errors='{"fullName":"Nom requis","phoneNumber":"Téléphone requis","consent":"Accord requis","server":"Erreur serveur","network":"Pas de connexion"}'>
    <input name="fullName" /><p data-error="fullName"></p>
    <input name="phoneNumber" /><p data-error="phoneNumber"></p>
    <select name="fitnessObjective"><option value=""></option></select>
    <select name="preferredMembershipDuration"><option value=""></option></select>
    <textarea name="message"></textarea><input name="website" />
    <input name="consent" type="checkbox" /><p data-error="consent"></p>
    <p data-error="form"></p><button type="submit">Envoyer</button>
  </form>
  <div data-lead-done tabindex="-1" hidden>
    <p data-title="Merci {name}."></p>
    <p data-sample-title="C’est noté, {name}."></p>
    <dl data-sample data-phone="Téléphone" data-objective="Objectif" data-duration="Durée"></dl>
    <button data-restart></button>
  </div>
</div>`;

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const submit = async () => {
  $('form').dispatchEvent(new Event('submit', { cancelable: true }));
  await new Promise((r) => setTimeout(r));
};
const fill = () => {
  $<HTMLInputElement>('[name=fullName]').value = 'Amira Test';
  $<HTMLInputElement>('[name=phoneNumber]').value = '20 123 456';
  $<HTMLInputElement>('[name=consent]').checked = true;
};
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('lead form', () => {
  const fetchMock = vi.fn<typeof fetch>();
  const track = vi.spyOn(tracking, 'track');

  beforeEach(() => {
    fetchMock.mockReset();
    track.mockClear();
    vi.stubGlobal('fetch', fetchMock);
    document.body.innerHTML = HTML;
    initLeadForm($('[data-lead]'), { landingPage: '/', utmSource: 'instagram' });
  });

  it('explains what is missing and sends nothing', async () => {
    await submit();
    expect(fetchMock).not.toHaveBeenCalled();
    expect($('[data-error=fullName]').textContent).toBe('Nom requis');
    expect($('[data-error=consent]').textContent).toBe('Accord requis');
    expect(document.activeElement).toBe($('[name=fullName]'));
  });

  it('sends nothing in the exported preview, and says so on the last screen', async () => {
    $('form').dataset.preview = 'Rien n’a été envoyé';
    fill();
    await submit();
    expect(fetchMock).not.toHaveBeenCalled();
    expect($('[data-lead-done]').hidden).toBe(false);
    expect($('[data-title]').textContent).toBe('Rien n’a été envoyé');
    expect($('[data-sample-title]').textContent).toBe('C’est noté, Amira.');
    expect($('[data-sample]').textContent).toBe('Téléphone : 20 123 456');
    expect(track).not.toHaveBeenCalledWith('generate_lead', expect.anything(), expect.anything());

    $('[data-restart]').click();
    expect($('[data-lead-done]').hidden).toBe(true);
    expect($<HTMLFormElement>('form').hidden).toBe(false);
  });

  it('thanks the visitor and records the conversion only once the API has saved the lead', async () => {
    let confirm!: (r: Response) => void;
    fetchMock.mockReturnValue(new Promise((r) => (confirm = r)));
    fill();
    await submit();
    expect(track).not.toHaveBeenCalledWith('generate_lead', expect.anything(), expect.anything());
    expect($('[data-lead-done]').hidden).toBe(true);

    confirm(answer(201, { firstName: 'Amira' }));
    await vi.waitFor(() => expect($('[data-lead-done]').hidden).toBe(false));
    expect($('[data-title]').textContent).toBe('Merci Amira.');
    expect(track).toHaveBeenCalledWith('generate_lead', { request_type: 'LAUNCH_OFFER' }, expect.any(String));
    const body = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    expect(body).toMatchObject({ fullName: 'Amira Test', requestType: 'LAUNCH_OFFER', origin: { utmSource: 'instagram' } });
  });

  it('ignores a double click', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    fill();
    await submit();
    await submit();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the field errors returned by the API', async () => {
    fetchMock.mockResolvedValue(answer(400, { detail: 'Invalide', errors: { phoneNumber: 'Numéro inconnu' } }));
    fill();
    await submit();
    await vi.waitFor(() => expect($('[data-error=phoneNumber]').textContent).toBe('Numéro inconnu'));
    expect($('[data-lead-done]').hidden).toBe(true);
    expect(track).not.toHaveBeenCalledWith('generate_lead', expect.anything(), expect.anything());
  });

  it('retries a lost request with the same key and keeps what was typed', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(answer(201, { firstName: 'Amira' }));
    fill();
    await submit();
    expect($('[data-error=form]').textContent).toBe('Pas de connexion');
    expect($<HTMLInputElement>('[name=fullName]').value).toBe('Amira Test');
    await submit();
    const ids = fetchMock.mock.calls.map((c) => JSON.parse(c[1]!.body as string).submissionId);
    expect(ids[0]).toBe(ids[1]);
  });
});

describe('phone check', () => {
  it.each(['20123456', '+216 55 123 456', '0033612345678', '71 123 456'])('accepts %s', (v) => expect(looksLikePhone(v)).toBe(true));
  it.each(['', '123', '0612345678', 'abcdefgh'])('refuses %s', (v) => expect(looksLikePhone(v)).toBe(false));
});
