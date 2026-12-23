import type { Observable } from 'rxjs';
import { CrudApiService } from '../../core/api/crud-api.service';
import type { ContentItem } from '../../core/models';

/** Content adds ordering and publication to plain CRUD. */
export class ContentApi extends CrudApiService<ContentItem, Record<string, unknown>> {
  constructor(module: string) {
    super(`/api/admin/content/${module}`);
  }

  publish(id: string, published: boolean): Observable<ContentItem> {
    return this.http.put<ContentItem>(`${this.url}/${id}/publication`, { published });
  }

  reorder(ids: string[]): Observable<void> {
    return this.http.put<void>(`${this.url}/order`, { ids });
  }
}
