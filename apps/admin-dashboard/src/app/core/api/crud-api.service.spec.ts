import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CampaignsApi } from '../../features/campaigns/campaigns.api';

describe('CrudApiService', () => {
  it('maps the five operations to REST requests', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(CampaignsApi);
    const http = TestBed.inject(HttpTestingController);
    const input = { name: 'A', source: 's', medium: 'm', identifier: 'a', startDate: null, endDate: null, active: true };

    api.list().subscribe();
    api.get('1').subscribe();
    api.create(input).subscribe();
    api.update('1', input).subscribe();
    api.remove('1').subscribe();

    const url = '/api/admin/campaigns';
    http.expectOne({ method: 'GET', url });
    http.expectOne({ method: 'GET', url: `${url}/1` });
    expect(http.expectOne({ method: 'POST', url }).request.body).toEqual(input);
    http.expectOne({ method: 'PUT', url: `${url}/1` });
    http.expectOne({ method: 'DELETE', url: `${url}/1` });
    http.verify();
  });
});
