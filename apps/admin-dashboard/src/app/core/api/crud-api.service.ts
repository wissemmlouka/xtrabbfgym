import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import type { Observable } from 'rxjs';

/**
 * Create, read, update and delete for one REST collection.
 *
 * T is what the API returns and Input what it accepts. A feature gets its service in one line:
 *
 *   @Injectable({ providedIn: 'root' })
 *   export class CampaignsApi extends CrudApiService<Campaign, CampaignInput> {
 *     constructor() { super('/api/admin/campaigns'); }
 *   }
 */
export abstract class CrudApiService<T extends { id: string }, Input = Partial<T>> {
  protected readonly http = inject(HttpClient);

  protected constructor(readonly url: string) {}

  list(): Observable<T[]> {
    return this.http.get<T[]>(this.url);
  }

  get(id: string): Observable<T> {
    return this.http.get<T>(`${this.url}/${id}`);
  }

  create(input: Input): Observable<T> {
    return this.http.post<T>(this.url, input);
  }

  update(id: string, input: Input): Observable<T> {
    return this.http.put<T>(`${this.url}/${id}`, input);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
