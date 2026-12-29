import { Component, input } from '@angular/core';
import type { MilanResult } from '../types';

@Component({
  selector: 'app-milan-view',
  standalone: true,
  template: `
    <section class="glass rounded-3xl p-5 md:p-7">
      <div class="flex items-end justify-between gap-4 mb-5">
        <div>
          <p class="text-xs uppercase tracking-[.25em] text-antique">Kundli Milan</p>
          <h2 class="font-display text-2xl">{{ result().compatibilityBand }}</h2>
        </div>
        <div class="text-right">
          <span class="font-display text-4xl text-antique">{{ result().totalScore }}</span>
          <span class="text-slate-400">/{{ result().maxScore }}</span>
        </div>
      </div>
      <div class="space-y-3">
        @for (kuta of result().kutas; track kuta.name) {
          <div>
            <div class="flex justify-between text-sm mb-1">
              <span>{{ kuta.name }} <span class="text-slate-500">({{ kuta.sanskritMeaning }})</span></span>
              <span class="text-antique">{{ kuta.score }}/{{ kuta.maxScore }}</span>
            </div>
            <div class="h-2 rounded-full bg-white/10 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r from-antique to-saffron" [style.width.%]="kuta.score / kuta.maxScore * 100"></div>
            </div>
          </div>
        }
      </div>
      <div class="mt-6 rounded-xl border border-antique/20 bg-black/20 p-4">
        <h3 class="font-semibold text-antique">Manglik & Relationship Synthesis</h3>
        <p class="mt-2 text-sm text-slate-300">{{ result().manglik.summary }}</p>
        <p class="mt-3 text-sm leading-7 text-parchment">{{ result().aiSummary }}</p>
      </div>
    </section>
  `,
})
export class MilanViewComponent {
  readonly result = input.required<MilanResult>();
}
