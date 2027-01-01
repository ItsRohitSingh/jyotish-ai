import { Injectable, signal } from '@angular/core';
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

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

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly ready = signal(false);
  readonly session = signal<Session | null>(null);
  readonly error = signal('');
  readonly loading = signal(false);
  readonly resetMode = signal(false);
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

    this.client.auth.onAuthStateChange((event, session) => {
      this.session.set(session);
      this.resetMode.set(event === 'PASSWORD_RECOVERY');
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

  async signUp(email: string, password: string, metadata: Record<string, unknown> = {}): Promise<void> {
    await this.authenticate(() =>
      this.client!.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.__JYOTISH_CONFIG__?.authRedirectUrl
            || `${window.location.origin}${window.location.pathname}`,
          data: metadata,
        },
      }),
    );
    if (!this.error()) {
      this.error.set('Please confirm your email address by clicking the link sent to your inbox. After confirmation, sign in again.');
    }
  }

  async signOut(): Promise<void> {
    this.error.set('');
    const { error } = await this.client!.auth.signOut();
    if (error) this.error.set(error.message);
  }

  async resetPassword(email: string): Promise<void> {
    this.error.set('');
    this.loading.set(true);
    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}#/reset-password`;
      const { error } = await this.client!.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) this.error.set(error.message);
      else this.error.set('Password reset link sent. Check your email.');
    } finally {
      this.loading.set(false);
    }
  }

  async updatePassword(password: string): Promise<void> {
    this.error.set('');
    this.loading.set(true);
    try {
      const { error } = await this.client!.auth.updateUser({ password });
      if (error) this.error.set(error.message);
      else this.error.set('Password updated successfully.');
    } finally {
      this.loading.set(false);
    }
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
