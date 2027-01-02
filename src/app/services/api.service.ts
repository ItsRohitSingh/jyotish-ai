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
import { AuthService } from './auth.service';

declare global {
  interface Window {
    __JYOTISH_CONFIG__?: {
      apiUrl?: string;
      supabaseUrl?: string;
      supabaseAnonKey?: string;
      authRedirectUrl?: string;
    };
  }
}

export const API_BASE =
  (globalThis as { window?: Window }).window?.__JYOTISH_CONFIG__?.apiUrl?.replace(/\/+$/, '') ||
  (globalThis as { localStorage?: Storage }).localStorage?.getItem('jyotish-api-url') ||
  'http://localhost:8787';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private async authHeaders(): Promise<Record<string, string>> {
    const token = await this.auth.accessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async history(): Promise<unknown[]> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.get<unknown[]>(`${API_BASE}/api/history`, { headers }));
  }

  async removeHistory(id: string, kind: 'chart' | 'chat' | 'milan' | 'transit'): Promise<void> {
    const headers = await this.authHeaders();
    await firstValueFrom(this.http.delete(`${API_BASE}/api/history/${encodeURIComponent(id)}?kind=${kind}`, { headers }));
  }

  async clearHistory(): Promise<void> {
    const headers = await this.authHeaders();
    await firstValueFrom(this.http.delete(`${API_BASE}/api/history`, { headers }));
  }

  async saveProfile(profile: Record<string, unknown>): Promise<void> {
    const headers = await this.authHeaders();
    const user = this.auth.session();
    await firstValueFrom(this.http.patch(
      `${API_BASE}/api/profile`,
      { ...profile, id: user?.user.id },
      { headers },
    ));
  }

  async profile(): Promise<unknown> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.get(`${API_BASE}/api/profile`, { headers }));
  }

  async usage(): Promise<{ used: number; limit: number; remaining: number; resetDate: string }> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.get<{ used: number; limit: number; remaining: number; resetDate: string }>(
      `${API_BASE}/api/usage`,
      { headers },
    ));
  }

  async calculate(input: BirthInput, consultationMode: 'single' | 'transit' = 'single'): Promise<KundliChartData> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.post<KundliChartData>(
      `${API_BASE}/api/kundli/calculate`,
      { ...input, consultationMode },
      { headers },
    ));
  }

  async milan(personA: BirthInput, personB: BirthInput, language: ReadingLanguage): Promise<MilanResult> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.post<MilanResult>(`${API_BASE}/api/kundli/milan`, {
      personA,
      personB,
      language,
    }, { headers }));
  }

  async predictions(chartData: KundliChartData, language: ReadingLanguage): Promise<LifeAreaPredictionsResult> {
    const headers = await this.authHeaders();
    return firstValueFrom(this.http.post<LifeAreaPredictionsResult>(
      `${API_BASE}/api/kundli/predictions`,
      { chartData, language },
      { headers },
    ));
  }

  async streamAsk(
    chartData: KundliChartData,
    question: string,
    history: ChatMessage[],
    language: ReadingLanguage,
    onChunk: (text: string) => void,
    sessionId?: string,
  ): Promise<void> {
    const token = await this.auth.accessToken();
    const response = await fetch(`${API_BASE}/api/kundli/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ chartData, question, history, language, sessionId }),
    });
    if (!response.ok || !response.body) {
      const body = await response.text();
      let message = body;
      try {
        const payload = JSON.parse(body) as { error?: string };
        if (payload.error) message = payload.error;
      } catch {}
      throw new Error(message || `Consultation failed (${response.status})`);
    }

    const remainingHeader = response.headers.get('X-RateLimit-Remaining');
    const limitHeader = response.headers.get('X-RateLimit-Limit');
    if (remainingHeader !== null) {
      window.dispatchEvent(new CustomEvent('jyotish-usage', {
        detail: {
          remaining: Number(remainingHeader),
          limit: Number(limitHeader ?? '5'),
        },
      }));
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

  async streamMilanAsk(
    milan: MilanResult,
    question: string,
    history: ChatMessage[],
    language: ReadingLanguage,
    onChunk: (text: string) => void,
  ): Promise<void> {
    const token = await this.auth.accessToken();
    const response = await fetch(`${API_BASE}/api/kundli/milan/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ milan, question, history, language }),
    });
    if (!response.ok || !response.body) {
      const body = await response.text();
      let message = body;
      try {
        const payload = JSON.parse(body) as { error?: string };
        if (payload.error) message = payload.error;
      } catch {}
      throw new Error(message || `Milan consultation failed (${response.status})`);
    }

    const remainingHeader = response.headers.get('X-RateLimit-Remaining');
    const limitHeader = response.headers.get('X-RateLimit-Limit');
    if (remainingHeader !== null) {
      window.dispatchEvent(new CustomEvent('jyotish-usage', {
        detail: { remaining: Number(remainingHeader), limit: Number(limitHeader ?? '5') },
      }));
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? '';
      for (const eventText of events) {
        let eventName = 'message';
        const dataLines: string[] = [];
        for (const line of eventText.split('\n')) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim();
          if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
        }
        const data = dataLines.join('\n');
        if (eventName === 'done' || data === '[DONE]') continue;
        if (eventName === 'token') {
          const payload = JSON.parse(data) as { text?: unknown };
          if (typeof payload.text === 'string') onChunk(payload.text);
        } else if (eventName === 'error') {
          const payload = JSON.parse(data) as { message?: unknown };
          throw new Error(typeof payload.message === 'string' ? payload.message : 'Milan consultation failed');
        }
      }
      if (done) break;
    }
  }
}
