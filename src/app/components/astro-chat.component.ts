import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideSend, LucideSparkles } from '@lucide/angular';
import type { ChatMessage, KundliChartData, ReadingLanguage } from '../types';
import { ApiService } from '../services/api.service';
import { ChartStoreService } from '../services/chart-store.service';
import { I18nService } from '../services/i18n.service';

@Component({
  selector: 'app-astro-chat',
  standalone: true,
  imports: [FormsModule, LucideSend, LucideSparkles],
  template: `
    <div class="flex items-center justify-between gap-3 mb-1">
      <div class="flex items-center gap-2">
        <svg lucideSparkles class="w-5 h-5 text-antique"></svg>
        <h3 class="font-display text-xl">{{ i18n.t('chat.title') }}</h3>
      </div>
      <button
        type="button"
        class="btn-secondary px-3 py-1 text-xs"
        [disabled]="streaming() || history().length === 0"
        (click)="clearChat()"
      >
        {{ i18n.t('chat.clear') }}
      </button>
    </div>
    <p class="text-sm text-slate-400 mb-4">{{ i18n.t('chat.subtitle') }}</p>
    <div class="mb-3 flex items-center justify-between gap-3 rounded-xl border border-antique/20 bg-antique/5 px-3 py-2 text-xs">
      <span class="text-slate-400">Free chats remaining today</span>
      <strong class="text-antique">{{ remaining() }}/{{ limit() }}</strong>
    </div>
    <div class="h-72 overflow-y-auto rounded-xl border border-white/10 bg-black/20 p-4 space-y-4" aria-live="polite">
      @for (message of history(); track $index) {
        <div [class.text-right]="message.role === 'user'">
          <div class="inline-block max-w-[88%] rounded-xl px-3 py-2 text-sm"
            [class.bg-antique/15]="message.role === 'assistant'" [class.bg-white/10]="message.role === 'user'">
            {{ message.content }}
          </div>
        </div>
      }
      @if (streaming()) {
        <div class="rounded-xl bg-antique/10 px-3 py-2 text-sm whitespace-pre-wrap">{{ response() }}<span class="animate-pulse">▌</span></div>
      }
    </div>
    <form class="mt-3 flex flex-col gap-2 sm:flex-row" (submit)="send($event)">
      <input class="field min-w-0" [(ngModel)]="question" name="question" [placeholder]="i18n.t('chat.placeholder')" />
      <button class="btn-primary px-4" [disabled]="streaming()" [attr.aria-label]="i18n.t('chat.send')">
        <svg lucideSend class="w-5 h-5"></svg>
      </button>
    </form>
    @if (error()) { <p class="mt-2 text-sm text-red-300">{{ error() }}</p> }
  `,
})
export class AstroChatComponent {
  readonly chart = input.required<KundliChartData>();
  readonly language = input<ReadingLanguage>('en');
  private readonly api = inject(ApiService);
  private readonly store = inject(ChartStoreService);
  readonly i18n = inject(I18nService);
  readonly history = signal<ChatMessage[]>([]);
  readonly response = signal('');
  readonly streaming = signal(false);
  readonly error = signal('');
  readonly remaining = signal(5);
  readonly limit = signal(5);
  question = '';

  constructor() {
    this.history.set(this.store.history());
    void this.api.usage().then((usage) => {
      this.remaining.set(usage.remaining);
      this.limit.set(usage.limit);
    }).catch(() => {});
  }

  clearChat(): void {
    if (this.streaming()) return;
    this.history.set([]);
    this.store.setHistory([]);
    this.response.set('');
    this.error.set('');
    this.question = '';
  }

  async send(event: Event): Promise<void> {
    event.preventDefault();
    const question = this.question.trim();
    if (!question || this.streaming()) return;
    const next = [...this.history(), { role: 'user' as const, content: question, timestamp: new Date().toISOString() }];
    this.history.set(next);
    this.store.setHistory(next);
    this.question = '';
    this.response.set('');
    this.streaming.set(true);
    this.error.set('');
    try {
      await this.api.streamAsk(this.chart(), question, next, this.language(), (chunk) => {
        this.response.update((value) => value + chunk);
      });
      const answer = this.response().trim();
      if (answer) {
        const completed = [...this.history(), { role: 'assistant' as const, content: answer, timestamp: new Date().toISOString() }];
        this.history.set(completed);
        this.store.setHistory(completed);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The reading could not be completed.';
      this.error.set(message);
      if (message.includes('Daily') || message.includes('limit')) {
        this.remaining.set(0);
      }
    } finally {
      this.streaming.set(false);
      void this.api.usage().then((usage) => {
        this.remaining.set(usage.remaining);
        this.limit.set(usage.limit);
      }).catch(() => {});
    }
  }
}
