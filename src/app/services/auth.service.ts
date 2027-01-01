import { Injectable, signal } from '@angular/core';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

declare global {
  interface Window {
    __JYOTISH_CONFIG__?: {
      apiUrl?: string;
      supabaseUrl?: string;
      supabaseAnonKey?: string;
    };
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly ready = signal(false);
  readonly session = signal<Session | null>(null);
  readonly error = signal('');
  readonly loading = signal(false);
  private readonly client: SupabaseClient | null;

  constructor() {
    const config = window.__JYOTISH_CONFIG__;
    this.client = config?.supabaseUrl && config.supabaseAnonKey
      ? createClient(config.supabaseUrl, config.supabaseAnonKey)
      : null;

    if (!this.client) {
      this.ready.set(true);
      return;
    }

    void this.client.auth.getSession().then(({ data }) => {
      this.session.set(data.session);
      this.ready.set(true);
    });

    this.client.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
      this.ready.set(true);
    });
  }

  get configured(): boolean {
    return Boolean(this.client);
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.authenticate(() =>
      this.client!.auth.signInWithPassword({ email, password }),
    );
  }

  async signUp(email: string, password: string): Promise<void> {
    await this.authenticate(() =>
      this.client!.auth.signUp({ email, password }),
    );
  }

  async signOut(): Promise<void> {
    this.error.set('');
    const { error } = await this.client!.auth.signOut();
    if (error) this.error.set(error.message);
  }

  async accessToken(): Promise<string | null> {
    const { data } = await this.client!.auth.getSession();
    return data.session?.access_token ?? null;
  }

  private async authenticate(action: () => Promise<{ error: { message: string } | null }>): Promise<void> {
    this.error.set('');
    this.loading.set(true);
    try {
      const { error } = await action();
      if (error) this.error.set(error.message);
    } finally {
      this.loading.set(false);
    }
  }
}
