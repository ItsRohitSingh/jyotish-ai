import { Component, effect, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import {
  LucideMapPin,
  LucideMoon,
  LucideSparkles,
  LucideUserRound,
} from '@lucide/angular';
import { AstroChatComponent } from './components/astro-chat.component';
import { ChartOverviewComponent } from './components/chart-overview.component';
import { DashaTimelineComponent } from './components/dasha-timeline.component';
import { KundliChartComponent } from './components/kundli-chart.component';
import { MilanViewComponent } from './components/milan-view.component';
import { ApiService } from './services/api.service';
import { ChartStoreService } from './services/chart-store.service';
import { CityService, PartnerCityService } from './services/city.service';
import { I18nService } from './services/i18n.service';
import { AuthService } from './services/auth.service';
import type {
  BirthInput,
  CityEntry,
  KundliChartData,
  LifeAreaPredictionsResult,
  MilanResult,
  ReadingLanguage,
} from './types';

interface HistoryEntry {
  id: string;
  kind: 'chat' | 'chart' | 'milan' | 'transit';
  title: string;
  chart: KundliChartData | null;
  milan?: MilanResult;
  messages: Array<{ role: 'user' | 'assistant'; content: string; timestamp?: string }>;
  language: ReadingLanguage;
  createdAt: string;
  updatedAt: string;
}

type ConsultationMode = 'single' | 'milan';

const initialBirth = (): BirthInput => ({
  name: '',
  dob: '',
  tob: '12:00',
  timeUnknown: false,
  place: '',
  lat: 28.6139,
  lng: 77.209,
  timezone: 'Asia/Kolkata',
});

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    FormField,
    LucideMapPin,
    LucideMoon,
    LucideSparkles,
    LucideUserRound,
    AstroChatComponent,
    ChartOverviewComponent,
    DashaTimelineComponent,
    KundliChartComponent,
    MilanViewComponent,
  ],
  template: `
    @if (!auth.ready()) {
      <main class="grid min-h-screen place-items-center px-4">
        <p class="text-sm text-slate-400">Loading account…</p>
      </main>
    } @else if (!auth.session()) {
      <main class="grid min-h-screen place-items-center px-4 py-8">
        <section class="glass w-full max-w-md rounded-3xl p-6 sm:p-8">
          <div class="mb-6 text-center">
            <p class="text-xs uppercase tracking-[.28em] text-antique">JyotishAI</p>
            <h1 class="font-display mt-2 text-3xl">{{ authMode() === 'signup' ? 'Create your account' : 'Welcome back' }}</h1>
            <p class="mt-2 text-sm text-slate-400">Sign in to access your authenticated Kundli workspace.</p>
          </div>
          @if (!auth.configured) {
            <p class="rounded-xl bg-red-950/40 p-3 text-sm text-red-200">
              Supabase is not configured. Add its URL and anon key to runtime-config.js.
            </p>
          } @else {
            <form (submit)="authenticate($event)" class="space-y-4">
              <label class="block text-sm text-slate-300">Email
                <input class="field mt-1" type="email" autocomplete="email" required [value]="email()"
                  (input)="email.set($any($event.target).value)" />
              </label>
              <label class="block text-sm text-slate-300">Password
                <input class="field mt-1" type="password" autocomplete="current-password" minlength="6" required
                  [value]="password()" (input)="password.set($any($event.target).value)" />
              </label>
              @if (auth.error()) { <p class="text-sm text-red-300">{{ auth.error() }}</p> }
              <button class="btn-primary w-full" [disabled]="auth.loading()">
                {{ auth.loading() ? 'Please wait…' : authMode() === 'signup' ? 'Create account' : 'Sign in' }}
              </button>
            </form>
            <button type="button" class="mt-4 w-full text-sm text-antique"
              (click)="authMode.set(authMode() === 'signup' ? 'signin' : 'signup')">
              {{ authMode() === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account' }}
            </button>
          }
        </section>
      </main>
    } @else {
    <main class="min-h-screen w-full overflow-x-hidden px-3 py-4 sm:px-4 md:px-8 md:py-8">
      <header class="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4 mb-8">
        <div class="flex min-w-0 items-center gap-3">
          <div class="grid h-11 w-11 place-items-center rounded-2xl border border-antique/30 bg-antique/10">
            <svg lucideMoon class="w-6 h-6 text-antique"></svg>
          </div>
          <div>
            <h1 class="font-display text-2xl tracking-wide">Jyotish<span class="gold-text">AI</span></h1>
            <p class="text-[10px] uppercase tracking-[.28em] text-slate-500">{{ i18n.t('app.tagline') }}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
        <select class="field w-full max-w-[12rem] py-2 text-sm sm:w-auto" aria-label="Reading language"
          [value]="language()" (change)="setLanguage($any($event.target).value)">
          <option value="en" [selected]="language() === 'en'">English</option>
          <option value="hi" [selected]="language() === 'hi'">हिंदी</option>
          <option value="hinglish" [selected]="language() === 'hinglish'">Hinglish</option>
        </select>
        <button type="button" class="btn-secondary px-3 py-2 text-xs" (click)="auth.signOut()">Sign out</button>
        </div>
      </header>

      @if (historyEntries().length || historyLoading()) {
        <section class="mx-auto mb-6 max-w-7xl rounded-2xl border border-antique/20 bg-black/20 p-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-xs uppercase tracking-[.25em] text-antique">Search history</p>
              <p class="text-sm text-slate-400">Open a previous Kundli and chat.</p>
            </div>
            @if (historyEntries().length) {
              <button type="button" class="btn-secondary px-3 py-1 text-xs" (click)="clearHistory()">Clear all history</button>
            }
          </div>
          @if (historyLoading()) {
            <p class="text-sm text-slate-400">Loading history…</p>
          } @else {
            <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              @for (entry of historyEntries(); track entry.id) {
                <div class="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-3">
                  <button type="button" class="min-w-0 flex-1 text-left" (click)="openHistory(entry)">
                    <span class="block truncate font-semibold text-antique">{{ entry.title }}</span>
                    <span class="block text-xs text-slate-400">{{ historyKindLabel(entry.kind) }} · {{ formatDate(entry.updatedAt) }}</span>
                  </button>
                  <button type="button" class="shrink-0 rounded-lg px-2 py-1 text-sm text-red-300 hover:bg-red-950/40"
                    [attr.aria-label]="'Remove ' + entry.title"
                    (click)="removeHistory(entry)">×</button>
                </div>
              }
            </div>
          }
        </section>
      }

      @if (!chartStore.activeChart() && !milanResult()) {
        <section class="mx-auto max-w-6xl grid lg:grid-cols-[1fr_1.15fr] gap-6 items-start">
          <div class="p-2 lg:p-8">
            <p class="text-xs uppercase tracking-[.35em] text-antique">{{ i18n.t('app.heroKicker') }}</p>
            <h2 class="font-display text-4xl md:text-6xl leading-tight mt-4">
              {{ i18n.t('app.heroTitle') }}<br/><span class="gold-text">{{ i18n.t('app.heroAccent') }}</span>
            </h2>
            <p class="mt-5 max-w-xl text-slate-300 leading-7">
              {{ i18n.t('app.heroText') }}
            </p>
            <div class="mt-8 grid grid-cols-3 gap-3 text-center">
              <div class="glass rounded-2xl p-3"><div class="text-antique text-xl">D1</div><div class="text-xs text-slate-400">Rashi</div></div>
              <div class="glass rounded-2xl p-3"><div class="text-antique text-xl">D9</div><div class="text-xs text-slate-400">Navamsa</div></div>
              <div class="glass rounded-2xl p-3"><div class="text-antique text-xl">36</div><div class="text-xs text-slate-400">Guna Milan</div></div>
            </div>
          </div>

          <form class="glass rounded-3xl p-5 md:p-7" (submit)="submit($event)">
            <div class="flex items-center gap-2 mb-5">
              <svg lucideSparkles class="w-5 h-5 text-antique"></svg>
              <h3 class="font-display text-xl">{{ i18n.t('app.consultation') }}</h3>
            </div>

            <div class="grid grid-cols-1 gap-2 mb-5 sm:grid-cols-2">
              <button type="button" class="btn-secondary" [class.selected]="mode() === 'single'" [attr.aria-pressed]="mode() === 'single'" (click)="setMode('single')">{{ i18n.t('app.single') }}</button>
              <button type="button" class="btn-secondary" [class.selected]="mode() === 'milan'" [attr.aria-pressed]="mode() === 'milan'" (click)="setMode('milan')">{{ i18n.t('app.milan') }}</button>
            </div>

            <div class="grid md:grid-cols-2 gap-4">
              <label class="text-sm text-slate-300">{{ i18n.t('app.fullName') }}
                <input class="field mt-1" [formField]="birthForm.name" [placeholder]="i18n.t('app.placeholderName')"/>
              </label>
              <label class="text-sm text-slate-300">{{ i18n.t('app.dob') }}
                <input class="field mt-1" type="date" [formField]="birthForm.dob"/>
              </label>
              <label class="text-sm text-slate-300">{{ i18n.t('app.birthTime') }}
                <input class="field mt-1" type="time" [formField]="birthForm.tob"/>
              </label>
              <label class="text-sm text-slate-300">{{ i18n.t('app.timeUnknown') }}
                <span class="field mt-1 flex items-center gap-2">
                  <input type="checkbox" [formField]="birthForm.timeUnknown"/> {{ i18n.t('app.sunriseFallback') }}
                </span>
              </label>
            </div>

            <label class="block mt-4 text-sm text-slate-300">{{ i18n.t('app.birthPlace') }}
              <div class="relative mt-1">
                <svg lucideMapPin class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-antique pointer-events-none"></svg>
                <input class="field field-with-icon" [formField]="birthForm.place"
                  (input)="city.query.set($any($event.target).value)" [placeholder]="i18n.t('app.placeholderCity')" autocomplete="off"/>
                @if (city.query().trim().length >= 3 && city.resource.value(); as response) {
                  @if (response.cities.length) {
                    <div class="absolute z-20 mt-1 w-full rounded-xl border border-antique/20 bg-midnight p-2 shadow-2xl">
                      @for (entry of response.cities; track entry.name + entry.country) {
                        <button type="button" class="w-full rounded-lg px-3 py-2 text-left hover:bg-antique/10"
                          (click)="selectCity(entry, false)">
                          <span class="block text-sm">{{ entry.name }}, {{ entry.state }}</span>
                          <span class="text-xs text-slate-500">{{ entry.country }} · {{ entry.timezone }}</span>
                        </button>
                      }
                    </div>
                  }
                }
              </div>
            </label>

            @if (mode() === 'milan') {
              <div class="mt-6 rounded-2xl border border-antique/20 p-4">
                <div class="flex items-center gap-2 mb-4"><svg lucideUserRound class="w-5 h-5 text-antique"></svg><h4 class="font-semibold">{{ i18n.t('app.partnerDetails') }}</h4></div>
                <div class="grid md:grid-cols-2 gap-4">
                  <label class="text-sm">{{ i18n.t('app.partnerName') }}<input class="field mt-1" [formField]="partnerForm.name"/></label>
                  <label class="text-sm">{{ i18n.t('app.dob') }}<input class="field mt-1" type="date" [formField]="partnerForm.dob"/></label>
                  <label class="text-sm">{{ i18n.t('app.birthTime') }}<input class="field mt-1" type="time" [formField]="partnerForm.tob"/></label>
                  <label class="relative block text-sm">{{ i18n.t('app.birthPlace') }}
                    <input class="field mt-1" [formField]="partnerForm.place"
                      (input)="partnerCity.query.set($any($event.target).value)" autocomplete="off"/>
                    @if (partnerCity.query().trim().length >= 3 && partnerCity.resource.value(); as response) {
                      @if (response.cities.length) {
                        <div class="absolute z-30 mt-1 w-full rounded-xl border border-antique/20 bg-midnight p-2 shadow-2xl">
                          @for (entry of response.cities; track entry.name + entry.country) {
                            <button type="button" class="block w-full rounded-lg px-3 py-2 text-left hover:bg-antique/10" (click)="selectCity(entry, true)">
                              {{ entry.name }}, {{ entry.country }}
                            </button>
                          }
                        </div>
                      }
                    }
                  </label>
                </div>
              </div>
            }

            <div class="mt-5">
              <label class="text-sm text-slate-300">{{ i18n.t('app.specificQuestion') }}</label>
              <textarea class="field mt-1 min-h-24" [value]="question()" (input)="question.set($any($event.target).value)"
                [placeholder]="i18n.t('app.placeholderQuestion')"></textarea>
              <div class="flex flex-wrap gap-2 mt-2">
                @for (chip of starterQuestions; track chip) {
                  <button type="button" class="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300 hover:border-antique/50"
                    (click)="question.set(chip)">{{ chip }}</button>
                }
              </div>
            </div>

            @if (error()) { <p class="mt-4 rounded-xl bg-red-950/40 p-3 text-sm text-red-200">{{ error() }}</p> }
            <button class="btn-primary w-full mt-5" [disabled]="loading()">
              {{ loading() ? i18n.t('app.calculating') : mode() === 'milan' ? i18n.t('app.compatibility') : i18n.t('app.reveal') }}
            </button>
          </form>
        </section>
      } @else {
        <section class="mx-auto max-w-7xl">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <p class="text-xs uppercase tracking-[.25em] text-antique">{{ i18n.t('app.workspace') }}</p>
              <h2 class="font-display text-2xl break-words sm:text-3xl">{{ chartStore.activeChart()?.meta?.name }}</h2>
            </div>
            <button class="btn-secondary w-full sm:w-auto" (click)="newChart()">{{ i18n.t('app.newChart') }}</button>
          </div>

          @if (milanResult(); as milan) {
            <app-milan-view [result]="milan"/>
          }

          @if (!milanResult()) {
          @if (chartStore.activeChart(); as chart) {
            <div class="grid min-w-0 gap-4 mt-5 xl:grid-cols-[1fr_1fr] xl:gap-5">
              <div class="glass min-w-0 rounded-2xl p-3 sm:rounded-3xl sm:p-5"><app-kundli-chart [chart]="chart"/></div>
              <div class="glass min-w-0 rounded-2xl p-3 sm:rounded-3xl sm:p-5"><app-dasha-timeline [dashas]="chart.dashas"/></div>
              <div class="glass min-w-0 rounded-2xl p-3 sm:rounded-3xl sm:p-5 xl:col-span-2">
                <app-chart-overview
                  [chart]="chart"
                  [predictions]="predictions()?.predictions ?? []"
                  [predictionsLoading]="predictionsLoading()"
                  [predictionsGenerated]="predictions()?.generated ?? false"/>
              </div>
              <div class="glass min-w-0 rounded-2xl p-3 sm:rounded-3xl sm:p-5 xl:col-span-2">
                <app-astro-chat [chart]="chart" [language]="language()"/>
              </div>
            </div>
          }
          }
        </section>
      }

      <footer class="mx-auto max-w-7xl mt-10 border-t border-white/10 pt-5 text-xs text-slate-500">
        {{ i18n.t('app.footer') }}
      </footer>
    </main>
    }
  `,
})
export class AppComponent {
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  readonly chartStore = inject(ChartStoreService);
  private readonly api = inject(ApiService);
  readonly city = inject(CityService);
  readonly partnerCity = inject(PartnerCityService);
  readonly mode = signal<ConsultationMode>('single');
  readonly language = signal<ReadingLanguage>('en');
  readonly loading = signal(false);
  readonly error = signal('');
  readonly question = signal('');
  readonly milanResult = signal<MilanResult | null>(null);
  readonly predictions = signal<LifeAreaPredictionsResult | null>(null);
  readonly predictionsLoading = signal(false);
  readonly authMode = signal<'signin' | 'signup'>('signin');
  readonly email = signal('');
  readonly password = signal('');
  readonly historyEntries = signal<HistoryEntry[]>([]);
  readonly historyLoading = signal(false);
  readonly birthModel = signal<BirthInput>(initialBirth());
  readonly partnerModel = signal<BirthInput>(initialBirth());
  readonly birthForm = form(this.birthModel, (birth) => {
    required(birth.name);
    required(birth.dob);
    required(birth.place);
  });
  readonly partnerForm = form(this.partnerModel, (partner) => {
    required(partner.name);
    required(partner.dob);
    required(partner.place);
  });

  constructor() {
    effect(() => {
      if (this.auth.ready() && this.auth.session()) {
        void this.loadHistory();
      }
    });
  }
  readonly starterQuestions = [
    'How will my career shift during this Saturn transit?',
    'When is my strongest window for marriage?',
    'What does my current Mahadasha mean?',
  ];

  formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
  }

  async loadHistory(): Promise<void> {
    this.historyLoading.set(true);
    try {
      this.historyEntries.set(await this.api.history() as HistoryEntry[]);
    } catch (error) {
      console.error('Failed to load history', error);
    } finally {
      this.historyLoading.set(false);
    }
  }

  openHistory(entry: HistoryEntry): void {
    if (entry.kind === 'milan' && entry.milan) {
      this.milanResult.set(entry.milan);
      this.chartStore.activeChart.set(null);
      return;
    }
    if (!entry.chart) return;
    this.milanResult.set(null);
    this.chartStore.save(entry.chart);
    this.chartStore.setHistory(entry.messages);
    localStorage.setItem('jyotish-ai-chat-session', entry.kind === 'chat' ? entry.id : '');
    this.predictions.set(null);
  }

  historyKindLabel(kind: HistoryEntry['kind']): string {
    if (kind === 'chat') return 'Kundli & chat';
    if (kind === 'milan') return 'Kundli Milan';
    if (kind === 'transit') return 'Transit';
    return 'Kundli';
  }

  async removeHistory(entry: HistoryEntry): Promise<void> {
    await this.api.removeHistory(entry.id, entry.kind);
    this.historyEntries.update((entries) => entries.filter((item) => item.id !== entry.id));
  }

  async clearHistory(): Promise<void> {
    await this.api.clearHistory();
    this.historyEntries.set([]);
  }

  async authenticate(event: Event): Promise<void> {
    event.preventDefault();
    if (this.authMode() === 'signup') {
      await this.auth.signUp(this.email(), this.password());
    } else {
      await this.auth.signIn(this.email(), this.password());
    }
  }

  setMode(mode: ConsultationMode): void {
    this.mode.set(mode);
    this.error.set('');
    this.city.query.set('');
    this.partnerCity.query.set('');
  }

  setLanguage(language: ReadingLanguage): void {
    this.language.set(language);
    this.i18n.setLanguage(language);
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
    const chart = this.chartStore.activeChart();
    if (chart) {
      this.predictionsLoading.set(true);
      this.api.predictions(chart, language)
        .then((result) => this.predictions.set(result))
        .catch((error) => console.error('Failed to refresh predictions', error))
        .finally(() => this.predictionsLoading.set(false));
    }

    const milan = this.milanResult();
    if (milan) {
      this.loading.set(true);
      this.api.milan(
        this.milanInputFromChart(milan.personAChart),
        this.milanInputFromChart(milan.personBChart),
        language,
      )
        .then((result) => this.milanResult.set(result))
        .catch((error) => console.error('Failed to refresh Kundli Milan', error))
        .finally(() => this.loading.set(false));
    }
  }

  newChart(): void {
    this.chartStore.activeChart.set(null);
    this.milanResult.set(null);
    this.predictions.set(null);
    this.error.set('');
  }

  private milanInputFromChart(chart: KundliChartData): BirthInput {
    return {
      name: chart.meta.name,
      dob: chart.meta.dob,
      tob: chart.meta.tob,
      timeUnknown: chart.meta.timeUnknown,
      place: chart.meta.place,
      lat: chart.meta.lat,
      lng: chart.meta.lng,
      timezone: chart.meta.timezone,
    };
  }

  selectCity(entry: CityEntry, partner: boolean): void {
    const update = (model: BirthInput): BirthInput => ({
      ...model,
      place: `${entry.name}, ${entry.state || entry.country}`,
      lat: entry.lat,
      lng: entry.lng,
      timezone: entry.timezone,
    });
    if (partner) {
      this.partnerModel.update(update);
      this.partnerCity.query.set('');
    } else {
      this.birthModel.update(update);
      this.city.query.set('');
    }
  }

  async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.birthForm().valid() || (this.mode() === 'milan' && !this.partnerForm().valid())) {
      this.error.set('Please complete the required birth details.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      if (this.mode() === 'milan') {
        const result = await this.api.milan(this.birthModel(), this.partnerModel(), this.language());
        this.milanResult.set(result);
        this.chartStore.activeChart.set(null);
      } else {
        const chart = await this.api.calculate(this.birthModel(), 'single');
        this.milanResult.set(null);
        this.chartStore.save(chart);
        this.predictions.set(null);
        this.predictionsLoading.set(true);
        this.api.predictions(chart, this.language())
          .then((result) => this.predictions.set(result))
          .catch((error) => {
            console.error('Failed to generate life predictions', error);
            this.predictions.set({
              predictions: [],
              generated: false,
            });
          })
          .finally(() => this.predictionsLoading.set(false));
      }
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Calculation failed.');
    } finally {
      this.loading.set(false);
    }
  }
}
