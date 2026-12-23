import { HttpClient, httpResource } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { FollowUp, FollowUpCounts } from '../../core/models';

const URL = '/api/admin/follow-ups';

@Injectable({ providedIn: 'root' })
export class FollowUpsApi {
  private readonly http = inject(HttpClient);
  /** Shared by the sidebar, the overview and the follow-up page. */
  readonly counts = httpResource<FollowUpCounts>(() => `${URL}/counts`);

  schedule(input: { leadId: string; scheduledAt: string; assignedUserId?: string | null; note?: string | null }) {
    return this.http.post<FollowUp>(URL, input);
  }

  update(id: string, changes: { scheduledAt?: string; assignedUserId?: string; status?: 'DONE' | 'CANCELLED'; note?: string | null }) {
    return this.http.patch<FollowUp>(`${URL}/${id}`, changes);
  }
}
