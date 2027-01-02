import { Component, computed, inject, input, output, signal } from '@angular/core';
import type {
  KundliChartData,
  LifeAreaPrediction,
  LifeAreaPredictionsResult,
  PlanetPosition,
  ReadingLanguage,
} from '../types';
import { ApiService } from '../services/api.service';
import { PdfService } from '../services/pdf.service';

@Component({
  selector: 'app-chart-overview',
  standalone: true,
  template: `
    <section class="space-y-5">
      <div>
        <p class="text-xs uppercase tracking-[.25em] text-antique">Birth chart overview</p>
        <h3 class="font-display text-2xl mt-1">Your Rashi &amp; life pattern</h3>
        <p class="text-sm text-slate-400 mt-2">Lahiri sidereal positions calculated for the exact birth date, time, and location.</p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="btn-secondary px-4 py-2 text-sm"
          [class.selected]="activeTab() === 'chart'" (click)="activeTab.set('chart')">Kundli</button>
        <button type="button" class="btn-secondary px-4 py-2 text-sm"
          [class.selected]="activeTab() === 'predictions'" (click)="openPredictions()">
          Detailed Predictions
        </button>
        <div class="relative ml-auto">
          <button type="button" class="btn-primary px-4 py-2 text-sm" (click)="downloadMenuOpen.set(!downloadMenuOpen())">
            Download Kundli PDF
          </button>
          @if (downloadMenuOpen()) {
            <div class="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-antique/30 bg-midnight p-2 shadow-2xl">
              <button type="button" class="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-antique/10"
                [disabled]="pdfLoading()"
                (click)="downloadPdf(false)">
                Download just Kundli
              </button>
              <button type="button" class="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-antique/10"
                [disabled]="pdfLoading()"
                (click)="downloadPdf(true)">
                {{ pdfLoading() ? 'Loading Predictions…' : 'Download Kundli with Predictions' }}
              </button>
            </div>
          }
        </div>
      </div>

      @if (activeTab() === 'predictions') {
      <div class="rounded-2xl border border-antique/20 bg-antique/5 p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p class="text-xs uppercase tracking-[.2em] text-antique">Gemini chart reading</p>
            <h4 class="font-display text-xl mt-1">Detailed predictions for life areas</h4>
          </div>
          @if (predictionsGenerated()) {
            <span class="rounded-full border border-antique/30 px-3 py-1 text-xs text-antique">Gemini generated</span>
          }
        </div>
        @if (predictionsLoading() || predictionRequestPending()) {
          <p class="mt-4 text-sm text-slate-300">Gemini is reading your chart…</p>
        } @else if (predictions().length) {
          <div class="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            @for (item of predictions(); track item.area) {
              <div class="rounded-xl border border-white/10 bg-black/20 p-4">
                <div class="font-semibold text-antique">{{ item.area }}</div>
                <p class="mt-2 text-sm leading-7 text-slate-300">{{ item.prediction }}</p>
              </div>
            }
          </div>
        } @else {
          <p class="mt-4 text-sm text-slate-400">Life-area predictions are unavailable. Configure Gemini on the worker and try again.</p>
        }
      </div>
      } @else {

      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div class="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-500">Lagna Rashi</div>
          <div class="mt-1 text-lg text-antique">{{ chart().ascendant.sign }}</div>
          <div class="text-xs text-slate-400">{{ chart().ascendant.degree.toFixed(2) }}° · {{ chart().ascendant.nakshatra }}</div>
        </div>
        <div class="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-500">Moon Rashi</div>
          <div class="mt-1 text-lg text-antique">{{ moon()?.sign ?? '—' }}</div>
          <div class="text-xs text-slate-400">{{ moon()?.nakshatra ?? '—' }} · Pada {{ moon()?.pada ?? '—' }}</div>
        </div>
        <div class="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-500">Sun Rashi</div>
          <div class="mt-1 text-lg text-antique">{{ sun()?.sign ?? '—' }}</div>
          <div class="text-xs text-slate-400">{{ sun()?.degree.toFixed(2) ?? '—' }}° in sign</div>
        </div>
        <div class="rounded-2xl border border-white/10 bg-black/20 p-4">
          <div class="text-xs uppercase tracking-wider text-slate-500">Ayanamsa</div>
          <div class="mt-1 text-lg text-antique">{{ chart().meta.ayanamsaFormatted }}</div>
          <div class="text-xs text-slate-400">Lahiri Chitrapaksha</div>
        </div>
      </div>

      <div class="grid md:grid-cols-[1.15fr_.85fr] gap-4">
        <div class="rounded-2xl border border-white/10 bg-black/20 p-4">
          <h4 class="font-semibold text-parchment">Birth snapshot</h4>
          <dl class="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="text-slate-500">Place</dt><dd>{{ chart().meta.place }}</dd>
            <dt class="text-slate-500">Coordinates</dt><dd>{{ chart().meta.lat.toFixed(4) }}°, {{ chart().meta.lng.toFixed(4) }}°</dd>
            <dt class="text-slate-500">Timezone</dt><dd>{{ chart().meta.timezone }}</dd>
            <dt class="text-slate-500">Birth (local)</dt><dd>{{ chart().meta.dob }} {{ chart().meta.tob }} · {{ chart().meta.timezone }}</dd>
            <dt class="text-slate-500">D9 Lagna</dt><dd>{{ chart().d9Ascendant.sign }} {{ chart().d9Ascendant.degree.toFixed(2) }}°</dd>
          </dl>
        </div>
        <div class="rounded-2xl border border-antique/20 bg-antique/5 p-4">
          <h4 class="font-semibold text-antique">Current cycle</h4>
          @for (dasha of chart().dashas; track dasha.startDate) {
            @if (dasha.isCurrent) {
              <p class="mt-3 text-sm text-slate-300">
                <span class="text-parchment font-semibold">{{ dasha.planet }} Mahadasha</span><br/>
                {{ dasha.startDate }} to {{ dasha.endDate }}
              </p>
              @for (antar of dasha.antardashas ?? []; track antar.startDate) {
                @if (antar.isCurrent) {
                  <p class="mt-2 text-sm text-slate-400">{{ antar.planet }} Antardasha · {{ antar.startDate }} to {{ antar.endDate }}</p>
                }
              }
            }
          }
          <p class="mt-3 text-xs leading-5 text-slate-400">{{ chart().sadeSati.summary }}</p>
        </div>
      </div>

      <div>
        <h4 class="font-display text-xl mb-3">Life-area houses</h4>
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          @for (house of houseAreas; track house.number) {
            <button type="button" class="rounded-xl border p-3 text-left transition-colors"
              [class]="selectedHouse() === house.number
                ? 'rounded-xl border border-antique/60 bg-antique/10 p-3 text-left transition-colors'
                : 'rounded-xl border border-white/10 bg-black/20 p-3 text-left transition-colors'"
              [attr.aria-expanded]="selectedHouse() === house.number"
              (click)="selectHouse(house.number)">
              <div class="flex items-center justify-between gap-2">
                <span class="text-antique font-semibold">{{ house.number }} · {{ house.name }}</span>
                <span class="text-xs text-slate-500">{{ houseInfo(house.number)?.sign }}</span>
              </div>
              <p class="mt-1 text-xs text-slate-400">{{ house.meaning }}</p>
              <p class="mt-2 text-xs text-slate-300">
                {{ housePlanets(house.number).length ? housePlanets(house.number).join(', ') : 'No natal grahas' }}
              </p>
            </button>
          }
        </div>
        @if (selectedArea(); as area) {
          <div class="mt-4 rounded-2xl border border-antique/30 bg-antique/5 p-5">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p class="text-xs uppercase tracking-[.2em] text-antique">House {{ area.number }} overview</p>
                <h5 class="font-display text-xl mt-1">{{ area.name }} · {{ houseInfo(area.number)?.sign }}</h5>
              </div>
              <button type="button" class="btn-secondary py-1 px-3 text-xs" (click)="clearSelection()">Close</button>
            </div>
            <p class="mt-3 text-sm leading-6 text-slate-300">{{ area.meaning }}</p>
            <div class="mt-4 rounded-xl border border-antique/20 bg-black/20 p-4">
              <p class="text-xs uppercase tracking-[.2em] text-antique">Chart-based reading</p>
              <p class="mt-2 text-sm leading-6 text-slate-300">{{ housePrediction(area.number) }}</p>
            </div>
            <div class="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
              <div class="rounded-xl border border-white/10 bg-black/20 p-3">
                <div class="text-xs uppercase tracking-wider text-slate-500">Sign</div>
                <div class="mt-1 text-parchment">{{ houseInfo(area.number)?.sign ?? '—' }}</div>
              </div>
              <div class="rounded-xl border border-white/10 bg-black/20 p-3">
                <div class="text-xs uppercase tracking-wider text-slate-500">Sign lord</div>
                <div class="mt-1 text-parchment">{{ houseInfo(area.number)?.lord ?? '—' }}</div>
              </div>
              <div class="rounded-xl border border-white/10 bg-black/20 p-3">
                <div class="text-xs uppercase tracking-wider text-slate-500">Natal grahas</div>
                <div class="mt-1 text-parchment">
                  {{ housePlanets(area.number).length ? housePlanets(area.number).join(', ') : 'None in this house' }}
                </div>
              </div>
            </div>
          </div>
        }
      </div>

      <div class="overflow-x-auto rounded-2xl border border-white/10">
        <div class="p-4 border-b border-white/10">
          <h4 class="font-display text-xl">Exact natal planetary positions</h4>
          <p class="text-xs text-slate-400 mt-1">Sidereal longitude is shown in degrees from 0° Aries.</p>
        </div>
        <table class="w-full min-w-[980px] text-left text-sm">
          <thead class="text-xs uppercase tracking-wider text-slate-500 bg-black/20">
            <tr>
              <th class="p-3">Graha</th><th>Sidereal longitude</th><th>Sign / degree</th>
              <th>Nakshatra / Pada</th><th>House</th><th>Dignity</th><th>D9 sign / degree</th>
            </tr>
          </thead>
          <tbody>
            @for (planet of chart().planets; track planet.name) {
              <tr class="border-t border-white/10">
                <td class="p-3 text-antique font-semibold">
                  {{ planet.name }}{{ planet.isRetrograde ? ' (R)' : '' }}{{ planet.isCombust ? ' (C)' : '' }}
                </td>
                <td>{{ planet.longitude.toFixed(4) }}°</td>
                <td>{{ planet.sign }} · {{ planet.degree.toFixed(4) }}°</td>
                <td>{{ planet.nakshatra }} · {{ planet.pada }}</td>
                <td>{{ planet.house }}</td>
                <td>{{ planet.dignity }}</td>
                <td>{{ d9Planet(planet.name)?.sign ?? '—' }} · {{ d9Planet(planet.name)?.degree.toFixed(4) ?? '—' }}°</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="overflow-x-auto rounded-2xl border border-white/10">
        <div class="p-4 border-b border-white/10">
          <h4 class="font-display text-xl">Current Gochara (transits)</h4>
          <p class="text-xs text-slate-400 mt-1">Positions relative to the natal Moon, calculated for today.</p>
        </div>
        <table class="w-full min-w-[720px] text-left text-sm">
          <thead class="text-xs uppercase tracking-wider text-slate-500 bg-black/20">
            <tr><th class="p-3">Graha</th><th>Sign / degree</th><th>House from Moon</th><th>Nakshatra</th><th>Status</th></tr>
          </thead>
          <tbody>
            @for (transit of chart().currentTransits; track transit.name) {
              <tr class="border-t border-white/10">
                <td class="p-3 text-antique">{{ transit.name }}</td>
                <td>{{ transit.sign }} · {{ transit.degree.toFixed(2) }}°</td>
                <td>{{ transit.houseFromMoon ?? '—' }}</td>
                <td>{{ transit.nakshatra }} · Pada {{ transit.pada }}</td>
                <td>{{ transit.isRetrograde ? 'Retrograde' : 'Direct' }}{{ transit.isCombust ? ' · Combust' : '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      }
    </section>
  `,
})
export class ChartOverviewComponent {
  private readonly api = inject(ApiService);
  private readonly pdf = inject(PdfService);
  readonly chart = input.required<KundliChartData>();
  readonly language = input<ReadingLanguage>('en');
  readonly predictions = input<LifeAreaPrediction[]>([]);
  readonly predictionsLoading = input(false);
  readonly predictionsGenerated = input(false);
  readonly predictionsLoaded = output<LifeAreaPredictionsResult>();
  readonly activeTab = signal<'chart' | 'predictions'>('chart');
  readonly downloadMenuOpen = signal(false);
  readonly predictionRequestPending = signal(false);
  readonly pdfLoading = signal(false);
  readonly selectedHouse = signal<number | null>(null);
  readonly selectedArea = computed(() =>
    this.houseAreas.find((house) => house.number === this.selectedHouse()),
  );
  readonly houseAreas = [
    { number: 1, name: 'Self', meaning: 'Identity, vitality, body, and first impressions.' },
    { number: 2, name: 'Wealth', meaning: 'Resources, speech, family values, and accumulation.' },
    { number: 3, name: 'Courage', meaning: 'Siblings, skills, communication, and initiative.' },
    { number: 4, name: 'Home', meaning: 'Home, mother, comfort, education, and inner peace.' },
    { number: 5, name: 'Creativity', meaning: 'Children, romance, learning, and creative intelligence.' },
    { number: 6, name: 'Health', meaning: 'Daily work, health routines, obstacles, and service.' },
    { number: 7, name: 'Partnerships', meaning: 'Marriage, contracts, alliances, and public relations.' },
    { number: 8, name: 'Transformation', meaning: 'Shared resources, inheritance, mystery, and renewal.' },
    { number: 9, name: 'Dharma', meaning: 'Higher learning, teachers, fortune, and purpose.' },
    { number: 10, name: 'Career', meaning: 'Profession, status, authority, and public contribution.' },
    { number: 11, name: 'Gains', meaning: 'Income, networks, aspirations, and support.' },
    { number: 12, name: 'Moksha', meaning: 'Rest, foreign lands, spirituality, and release.' },
  ];

  moon(): PlanetPosition | undefined {
    return this.chart().planets.find((planet) => planet.name === 'Moon');
  }

  sun(): PlanetPosition | undefined {
    return this.chart().planets.find((planet) => planet.name === 'Sun');
  }

  d9Planet(name: PlanetPosition['name']): PlanetPosition | undefined {
    return this.chart().d9Planets.find((planet) => planet.name === name);
  }

  houseInfo(house: number) {
    return this.chart().houses.find((item) => item.house === house);
  }

  housePlanets(house: number): string[] {
    return this.houseInfo(house)?.planets ?? [];
  }

  housePrediction(house: number): string {
    const area = this.houseAreas.find((item) => item.number === house);
    const info = this.houseInfo(house);
    const planets = this.chart().planets.filter((planet) => planet.house === house);
    const signLord = info
      ? this.chart().planets.find((planet) => planet.name === info.lord)
      : undefined;

    if (!area || !info) {
      return 'House information is unavailable for this chart.';
    }

    if (planets.length) {
      const planetReadings = planets.map((planet) => {
        const strength = planet.dignity === 'Exalted' || planet.dignity === 'Own Sign'
          ? 'strong and expressive'
          : planet.dignity === 'Debilitated'
            ? 'more tested, requiring patience'
            : 'moderately expressed';
        const motion = planet.isRetrograde ? ' Retrograde can make the lesson inward or revisited.' : '';
        const combustion = planet.isCombust ? ' Combustion may soften direct expression.' : '';
        return `${planet.name} (${planet.dignity}) is ${strength} here and ${this.planetEffect(planet.name)}.${motion}${combustion}`;
      }).join(' ');

      return `Your ${area.name.toLowerCase()} area is activated by ${planets.map((planet) => planet.name).join(', ')} in ${info.sign}. ${planetReadings}`;
    }

    if (signLord) {
      const lordArea = this.houseAreas.find((item) => item.number === signLord.house);
      return `No natal graha occupies this house. The ${info.sign} sign lord, ${signLord.name}, is in house ${signLord.house}${lordArea ? ` (${lordArea.name.toLowerCase()})` : ''} with ${signLord.dignity.toLowerCase()} dignity. This links your ${area.name.toLowerCase()} area to that house, so results develop through ${lordArea?.name.toLowerCase() ?? 'that life area'} themes.`;
    }

    return `This house falls in ${info.sign}, and no natal graha directly occupies it. Its result is mainly shaped by the sign lord ${info.lord} and the wider chart pattern.`;
  }

  planetEffect(name: PlanetPosition['name']): string {
    const effects: Record<PlanetPosition['name'], string> = {
      Sun: 'adds visibility, authority, and self-confidence',
      Moon: 'adds emotional sensitivity and adaptability',
      Mars: 'adds initiative, courage, and decisive action',
      Mercury: 'adds analysis, communication, and practical skill',
      Jupiter: 'adds wisdom, expansion, and beneficial guidance',
      Venus: 'adds harmony, attraction, comfort, and creativity',
      Saturn: 'adds discipline, patience, and long-term effort',
      Rahu: 'adds unconventional ambition and intense experimentation',
      Ketu: 'adds detachment, introspection, and spiritual insight',
    };
    return effects[name];
  }

  selectHouse(house: number): void {
    this.selectedHouse.update((selected) => selected === house ? null : house);
  }

  clearSelection(): void {
    this.selectedHouse.set(null);
  }

  openPredictions(): void {
    this.activeTab.set('predictions');
    if (this.predictions().length || this.predictionsLoading() || this.predictionRequestPending()) return;

    this.predictionRequestPending.set(true);
    void this.api.predictions(this.chart(), this.language())
      .then((result) => {
        this.predictionsLoaded.emit(result);
      })
      .catch((error) => console.error('Failed to load detailed predictions', error))
      .finally(() => this.predictionRequestPending.set(false));
  }

  async downloadPdf(includePredictions: boolean): Promise<void> {
    this.downloadMenuOpen.set(false);
    if (!includePredictions) {
      await this.pdf.downloadKundli(this.chart());
      return;
    }

    this.pdfLoading.set(true);
    try {
      let predictions = this.predictions();
      if (!predictions.length) {
        const result = await this.api.predictions(this.chart(), this.language());
        predictions = result.predictions;
        this.predictionsLoaded.emit(result);
      }
      await this.pdf.downloadKundli(this.chart(), predictions);
    } catch (error) {
      console.error('Failed to load predictions for PDF', error);
    } finally {
      this.pdfLoading.set(false);
    }
  }
}
