import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type {
  BirthInput,
  ChatMessage,
  KundliChartData,
  LifeAreaPredictionsResult,
  MilanResult,
  ReadingLanguage,
} from '../types';

declare global {
  interface Window {
    __JYOTISH_CONFIG__?: { apiUrl?: string };
  }
}

export const API_BASE =
  (globalThis as { window?: Window }).window?.__JYOTISH_CONFIG__?.apiUrl?.replace(/\/+$/, '') ||
  (globalThis as { localStorage?: Storage }).localStorage?.getItem('jyotish-api-url') ||
  'http://localhost:8787';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  calculate(input: BirthInput): Promise<KundliChartData> {
    return firstValueFrom(this.http.post<KundliChartData>(`${API_BASE}/api/kundli/calculate`, input));
  }

  milan(personA: BirthInput, personB: BirthInput, language: ReadingLanguage): Promise<MilanResult> {
    return firstValueFrom(this.http.post<MilanResult>(`${API_BASE}/api/kundli/milan`, {
      personA,
      personB,
      language,
    }));
  }

  predictions(chartData: KundliChartData, language: ReadingLanguage): Promise<LifeAreaPredictionsResult> {
    return firstValueFrom(this.http.post<LifeAreaPredictionsResult>(
      `${API_BASE}/api/kundli/predictions`,
      { chartData, language },
    ));
  }

  async streamAsk(
    chartData: KundliChartData,
    question: string,
    history: ChatMessage[],
    language: ReadingLanguage,
    onChunk: (text: string) => void,
  ): Promise<void> {
    const response = await fetch(`${API_BASE}/api/kundli/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ chartData, question, history, language }),
    });
    if (!response.ok || !response.body) {
      const body = await response.text();
      throw new Error(body || `Consultation failed (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const processEvent = (eventText: string): boolean => {
      let eventName = 'message';
      const dataLines: string[] = [];

      for (const line of eventText.split('\n')) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).replace(/^ /, ''));
        }
      }

      if (dataLines.length === 0) return false;
      const data = dataLines.join('\n');
      if (data === '[DONE]' || eventName === 'done') return true;

      if (eventName === 'token') {
        const payload = JSON.parse(data) as { text?: unknown };
        if (typeof payload.text !== 'string') {
          throw new Error('The consultation stream returned an invalid token.');
        }
        onChunk(payload.text);
      } else if (eventName === 'error') {
        const payload = JSON.parse(data) as { message?: unknown };
        throw new Error(
          typeof payload.message === 'string'
            ? payload.message
            : 'The consultation stream returned an error.',
        );
      }

      return false;
    };

    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const events = buffer.replaceAll('\r\n', '\n').split('\n\n');
      buffer = events.pop() ?? '';
      for (const event of events) {
        if (processEvent(event)) return;
      }
      if (done) {
        if (buffer && processEvent(buffer)) return;
        break;
      }
    }
  }
}
