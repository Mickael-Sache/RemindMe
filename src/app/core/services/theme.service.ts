import { Injectable, inject, signal } from '@angular/core';
import { UserService } from './user.service';

export type Theme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'remindme-theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly userService = inject(UserService);
  readonly currentTheme = signal<Theme>('light');

  constructor() {
    this.applyStoredTheme();
  }

  // Read user or system preference for theme
  applyStoredTheme(): void {
    // Option #1 : Preference stored by user
    const stored = localStorage.getItem('remindme-theme');

    // User has previously set a theme preference
    if (stored === 'light' || stored === 'dark') {
      this.currentTheme.set(stored);
      this.applyThemeClass(stored);
      return;
    }

    // Option #2 : Preference set on system
    const preferDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme: Theme = preferDark ? 'dark' : 'light';
    this.currentTheme.set(theme);
    this.applyThemeClass(theme);
  }

  // Apply a theme (class, signal, localStorage) without writing to the user profile
  applyTheme(theme: Theme): void {
    this.currentTheme.set(theme);
    this.applyThemeClass(theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }

  clearStoredTheme(): void {
    localStorage.removeItem(THEME_STORAGE_KEY);
  }

  // Toggle between themes (visual change is immediate, profile persistence is awaited)
  async toggleTheme(): Promise<void> {
    await this.setTheme(this.currentTheme() === 'light' ? 'dark' : 'light');
  }

  // Apply the theme right away, then persist it into the user profile.
  // A persistence error is propagated to the caller (the theme stays applied).
  async setTheme(theme: Theme): Promise<void> {
    this.applyTheme(theme);
    await this.userService.updateUser({ theme });
  }

  // Set CSS style class
  private applyThemeClass(theme: Theme): void {
    const body = document.body;

    // Remove class  from body
    body.classList.remove('theme-light', 'theme-dark');

    // Apply current related theme class
    body.classList.add(`theme-${theme}`);
  }
}
