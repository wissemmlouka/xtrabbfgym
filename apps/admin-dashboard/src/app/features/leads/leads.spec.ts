import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import type { Permission } from '../../core/models';
import LeadDetail from './lead-detail';
import LeadList from './lead-list';

const lead = {
  id: 'l1',
  version: 3,
  fullName: 'Amira Test',
  phoneNumber: '+21620123456',
  requestType: 'LAUNCH_OFFER',
  source: 'instagram',
  status: 'NEW',
  createdAt: '2026-12-20T09:00:00Z',
  consentTimestamp: '2026-12-20T09:00:00Z',
  consentVersion: '2026-12',
  statusHistory: [],
};

async function open(permissions: Permission[]) {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
  const http = TestBed.inject(HttpTestingController);
  TestBed.inject(AuthService).restore().subscribe();
  http.expectOne('/api/admin/auth/session').flush({ user: { permissions, roles: [] } });
  return http;
}

describe('lead list', () => {
  it('sends the filters of the address to the API and to the CSV export', async () => {
    const http = await open(['LEADS_EXPORT', 'LEADS_ASSIGN']);
    const fixture = TestBed.createComponent(LeadList);
    fixture.componentRef.setInput('statut', 'NEW');
    fixture.componentRef.setInput('responsable', 'aucun');
    fixture.componentRef.setInput('page', '2');
    fixture.detectChanges();

    const request = http.expectOne((r) => r.url === '/api/admin/leads').request;
    expect(request.params.toString()).toBe('status=NEW&unassigned=true&sort=createdAt&direction=desc&page=1&size=25');
    const link = fixture.nativeElement.querySelector('a[download]') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/api/admin/leads/export?status=NEW&unassigned=true&sort=createdAt&direction=desc');
  });

  it('hides export and assignment from people without the right', async () => {
    await open([]);
    const fixture = TestBed.createComponent(LeadList);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[download]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Responsable"]')).toBeNull();
  });
});

describe('lead file', () => {
  it('records a call in the timeline', async () => {
    const http = await open([]);
    const fixture = TestBed.createComponent(LeadDetail);
    fixture.componentRef.setInput('id', 'l1');
    fixture.detectChanges();
    http.expectOne('/api/admin/leads/l1').flush(lead);
    http.expectOne((r) => r.url.endsWith('/activities')).flush({ items: [], page: 0, size: 50, total: 0 });
    http.expectOne('/api/admin/follow-ups/by-lead/l1').flush([]);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('Amira Test');
    });

    const root = fixture.nativeElement as HTMLElement;
    ([...root.querySelectorAll('.segmented button')] as HTMLButtonElement[]).find((b) => b.textContent === 'Appel')!.click();
    const text = root.querySelector('textarea')!;
    text.value = 'A répondu';
    text.dispatchEvent(new Event('input'));
    const submit = new Event('submit', { cancelable: true });
    root.querySelector('form')!.dispatchEvent(submit);

    expect(submit.defaultPrevented).toBe(true);
    expect(http.expectOne({ method: 'POST', url: '/api/admin/leads/l1/activities' }).request.body).toEqual({ type: 'CALL', description: 'A répondu' });
  });
});
