import { Injectable, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import type { CityEntry } from '../types';
import { API_BASE } from './api.service';

interface CityResponse { cities: CityEntry[]; source: string; }

@Injectable({ providedIn: 'root' })
export class CityService {
  readonly query = signal('');
  readonly resource = httpResource<CityResponse>(
    () => {
      const q = this.query().trim();
      return q.length >= 3
        ? { url: `${API_BASE}/api/cities`, params: { q } }
        : undefined;
    },
    { defaultValue: { cities: [], source: 'bundled' } },
  );
}
