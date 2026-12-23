import { Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { CrudApiService } from '../../core/api/crud-api.service';
import type { Permission, RoleCode, TeamMember } from '../../core/models';

export interface TeamMemberInput {
  email?: string;
  temporaryPassword?: string;
  fullName: string;
  enabled?: boolean;
  roles: RoleCode[];
}

@Injectable({ providedIn: 'root' })
export class UsersApi extends CrudApiService<TeamMember, TeamMemberInput> {
  constructor() {
    super('/api/admin/users');
  }

  resetPassword(id: string, temporaryPassword: string): Observable<void> {
    return this.http.post<void>(`${this.url}/${id}/password`, { temporaryPassword });
  }

  setManagerPermissions(permissions: Permission[]): Observable<void> {
    return this.http.put<void>(`${this.url}/roles/manager`, { permissions });
  }
}
