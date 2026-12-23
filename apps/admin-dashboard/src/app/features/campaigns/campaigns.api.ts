import { Injectable } from '@angular/core';
import { CrudApiService } from '../../core/api/crud-api.service';
import type { Campaign, CampaignInput } from '../../core/models';

@Injectable({ providedIn: 'root' })
export class CampaignsApi extends CrudApiService<Campaign, CampaignInput> {
  constructor() {
    super('/api/admin/campaigns');
  }
}
