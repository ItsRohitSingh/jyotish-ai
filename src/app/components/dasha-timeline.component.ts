import { Component, input } from '@angular/core';
import type { DashaPeriod } from '../types';

@Component({
  selector: 'app-dasha-timeline',
  standalone: true,
  template: `
    <div class="flex items-center justify-between mb-4">
      <div>
        <h3 class="font-display text-xl">Vimshottari Dasha</h3>
        <p class="text-xs text-slate-400">Mahadasha and active Antardasha</p>
      </div>
      <span class="rounded-full border border-antique/30 px-3 py-1 text-xs text-antique">Lahiri</span>
    </div>
    <div class="space-y-3">
      @for (period of dashas(); track period.startDate) {
        <div class="rounded-xl border p-3" [class.border-antique]="period.isCurrent" [class.border-white/10]="!period.isCurrent">
          <div class="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <div>
              <span class="font-semibold" [class.text-antique]="period.isCurrent">{{ period.planet }}</span>
              @if (period.isCurrent) { <span class="ml-2 text-xs text-antique">CURRENT</span> }
            </div>
            <span class="text-[11px] text-slate-400 sm:text-xs">{{ period.startDate }} → {{ period.endDate }}</span>
          </div>
          @if (period.isCurrent && period.antardashas) {
            <div class="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
              @for (antardasha of period.antardashas; track antardasha.startDate) {
                <div class="rounded-lg px-2 py-2 text-xs" [class.bg-antique/15]="antardasha.isCurrent" [class.bg-black/20]="!antardasha.isCurrent">
                  <div [class.text-antique]="antardasha.isCurrent">{{ antardasha.planet }} AD</div>
                  <div class="text-slate-500">{{ antardasha.startDate }}</div>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class DashaTimelineComponent {
  readonly dashas = input.required<DashaPeriod[]>();
}
