import { Injectable, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import type { CityEntry } from '../types';
import { API_BASE } from './api.service';
import { AuthService } from './auth.service';

interface CityResponse { cities: CityEntry[]; source: string; }

@Injectable({ providedIn: 'root' })
export class CityService {
  private readonly auth = inject(AuthService);
  readonly query = signal('');
  readonly resource = httpResource<CityResponse>(
    () => {
      const q = this.query().trim();
      const token = this.auth.session()?.access_token;
      return q.length >= 3
        ? {
            url: `${API_BASE}/api/cities`,
            params: { q },
            headers: { Authorization: token ? `Bearer ${token}` : '' },
          }
        : undefined;
    },
    { defaultValue: { cities: [], source: 'bundled' } },
  );
}

@Injectable({ providedIn: 'root' })
export class PartnerCityService extends CityService {}
