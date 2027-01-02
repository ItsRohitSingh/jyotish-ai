import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MilanResult } from '../types';
import { ApiService } from '../services/api.service';
import { PdfService } from '../services/pdf.service';

@Component({
  selector: 'app-milan-view',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="glass rounded-3xl p-5 md:p-7">
      <div class="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <p class="text-xs uppercase tracking-[.25em] text-antique">Kundli Milan</p>
          <h2 class="font-display text-2xl">{{ result().compatibilityBand }}</h2>
        </div>
        <div class="text-right">
          <span class="font-display text-4xl text-antique">{{ result().totalScore }}</span>
          <span class="text-slate-400">/{{ result().maxScore }}</span>
        </div>
        <button type="button" class="btn-primary px-4 py-2 text-sm" (click)="downloadPdf()">Download Milan PDF</button>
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

      <div class="mt-6 rounded-xl border border-white/10 bg-black/20 p-4">
        <div class="flex items-center justify-between gap-3">
          <h3 class="font-semibold text-antique">Chat about this Milan</h3>
          <span class="text-xs text-slate-400">{{ remaining() }}/{{ limit() }} shared chats remaining</span>
        </div>
        <div class="mt-3 max-h-72 space-y-3 overflow-y-auto rounded-xl border border-white/10 p-3">
          @for (message of history(); track $index) {
            <p class="whitespace-pre-wrap text-sm leading-6"
              [class.text-right]="message.role === 'user'"
              [class.text-antique]="message.role === 'assistant'">{{ message.content }}</p>
          }
          @if (streaming()) {
            <p class="whitespace-pre-wrap text-sm leading-6 text-antique">{{ response() }}▌</p>
          }
        </div>
        <form class="mt-3 flex gap-2" (submit)="send($event)">
          <input class="field min-w-0" [(ngModel)]="question" name="milanQuestion"
            placeholder="Ask about compatibility, strengths, or concerns…" />
          <button class="btn-primary px-4" [disabled]="streaming() || remaining() <= 0 || !question.trim()">Ask</button>
        </form>
        @if (error()) {
          <p class="mt-2 text-sm text-red-300">{{ error() }}</p>
        }
      </div>
    </section>
  `,
})
export class MilanViewComponent {
  private readonly api = inject(ApiService);
  private readonly pdf = inject(PdfService);
  readonly result = input.required<MilanResult>();
  readonly history = signal<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  readonly response = signal('');
  readonly streaming = signal(false);
  readonly error = signal('');
  readonly remaining = signal(5);
  readonly limit = signal(5);
  question = '';

  constructor() {
    void this.api.usage().then((usage) => {
      this.remaining.set(usage.remaining);
      this.limit.set(usage.limit);
    }).catch(() => {});
  }

  downloadPdf(): void {
    void this.pdf.downloadMilan(this.result());
  }

  async send(event: Event): Promise<void> {
    event.preventDefault();
    const question = this.question.trim();
    if (!question || this.streaming()) return;
    this.history.update((value) => [...value, { role: 'user', content: question }]);
    this.question = '';
    this.response.set('');
    this.streaming.set(true);
    this.error.set('');
    try {
      await this.api.streamMilanAsk(this.result(), question, this.history(), 'en', (chunk) => {
        this.response.update((value) => value + chunk);
      });
      const answer = this.response().trim();
      if (answer) this.history.update((value) => [...value, { role: 'assistant', content: answer }]);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Milan reading could not be completed.');
    } finally {
      this.streaming.set(false);
      this.response.set('');
      void this.api.usage().then((usage) => {
        this.remaining.set(usage.remaining);
        this.limit.set(usage.limit);
      }).catch(() => {});
    }
  }
}
