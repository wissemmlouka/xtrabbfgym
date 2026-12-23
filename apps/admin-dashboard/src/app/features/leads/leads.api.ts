import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Lead, LeadActivity, LeadStatus } from '../../core/models';

/** A lead is never created or edited as a whole here: each action has its own request and its own trace. */
@Injectable({ providedIn: 'root' })
export class LeadsApi {
  static readonly URL = '/api/admin/leads';
  private readonly http = inject(HttpClient);

  changeStatus(lead: Lead, status: LeadStatus, note: string | null) {
    return this.http.patch<Lead>(`${LeadsApi.URL}/${lead.id}/status`, { status, note, version: lead.version });
  }

  assign(id: string, userId: string | null) {
    return this.http.patch<Lead>(`${LeadsApi.URL}/${id}/assignment`, { userId });
  }

  log(id: string, type: 'NOTE' | 'CALL' | 'WHATSAPP', description: string) {
    return this.http.post<LeadActivity>(`${LeadsApi.URL}/${id}/activities`, { type, description });
  }

  anonymize(id: string) {
    return this.http.post<Lead>(`${LeadsApi.URL}/${id}/anonymize`, null);
  }

  remove(id: string) {
    return this.http.delete<void>(`${LeadsApi.URL}/${id}`);
  }

  applyRetention() {
    return this.http.post<{ anonymized: number }>(`${LeadsApi.URL}/retention/apply`, null);
  }
}
