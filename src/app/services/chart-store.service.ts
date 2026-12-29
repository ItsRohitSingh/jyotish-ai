import { Injectable, computed, signal } from '@angular/core';
import type { ChatMessage, KundliChartData } from '../types';

interface SavedChart {
  id: string;
  chart: KundliChartData;
  savedAt: string;
}

@Injectable({ providedIn: 'root' })
export class ChartStoreService {
  private readonly storageKey = 'jyotish-ai-charts';
  private readonly historyKey = 'jyotish-ai-history';
  readonly charts = signal<SavedChart[]>(this.readCharts());
  readonly activeChart = signal<KundliChartData | null>(null);
  readonly history = signal<ChatMessage[]>(this.readHistory());
  readonly hasCharts = computed(() => this.charts().length > 0);

  activate(chart: KundliChartData): void {
    this.activeChart.set(chart);
  }

  save(chart: KundliChartData): void {
    const id = `${chart.meta.name}-${chart.meta.dob}-${chart.meta.tob}`.toLowerCase();
    const existing = this.charts().filter((item) => item.id !== id);
    const next = [{ id, chart, savedAt: new Date().toISOString() }, ...existing].slice(0, 12);
    this.charts.set(next);
    localStorage.setItem(this.storageKey, JSON.stringify(next));
    this.activeChart.set(chart);
  }

  setHistory(history: ChatMessage[]): void {
    this.history.set(history);
    localStorage.setItem(this.historyKey, JSON.stringify(history.slice(-40)));
  }

  private readCharts(): SavedChart[] {
    try {
      return JSON.parse(localStorage.getItem(this.storageKey) ?? '[]') as SavedChart[];
    } catch {
      return [];
    }
  }

  private readHistory(): ChatMessage[] {
    try {
      return JSON.parse(localStorage.getItem(this.historyKey) ?? '[]') as ChatMessage[];
    } catch {
      return [];
    }
  }
}
