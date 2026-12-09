import { DestroyRef, Injectable, Signal, computed, effect, inject, signal } from '@angular/core';
import { UserService } from './user.service';

const REDUCE_MOTION_STORAGE_KEY = 'remindme-reduce-motion';
const REDUCE_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const REDUCE_MOTION_CLASS = 'reduce-motion';

@Injectable({
  providedIn: 'root',
})
export class MotionService {
  private readonly userService = inject(UserService);

  private readonly mediaQuery = window.matchMedia(REDUCE_MOTION_QUERY);
  private readonly _systemReducedMotion = signal(this.mediaQuery.matches);
  /** Réglage système (OS / navigateur). Prioritaire sur la préférence de l'application. */
  readonly systemReducedMotion = this._systemReducedMotion.asReadonly();

  // Read once: used until the profile is loaded
  private readonly bootCache = MotionService.readCache();

  /** Préférence du profil ; tant que le profil n'est pas chargé, valeur du cache localStorage. */
  readonly userReducedMotion: Signal<boolean> = computed(() => {
    const user = this.userService.currentUser();
    return user ? user.reduceMotion === true : this.bootCache;
  });

  /** État effectif : système OU utilisateur. */
  readonly reducedMotion: Signal<boolean> = computed(
    () => this._systemReducedMotion() || this.userReducedMotion()
  );

  constructor() {
    const onChange = (event: MediaQueryListEvent): void => {
      this._systemReducedMotion.set(event.matches);
    };
    this.mediaQuery.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.mediaQuery.removeEventListener('change', onChange));

    // Synchronous: applied before the first render (service created by provideAppInitializer)
    this.applyClass(this.reducedMotion());

    effect(() => this.applyClass(this.reducedMotion()));

    effect(() => {
      const user = this.userService.currentUser();
      if (user) {
        try {
          localStorage.setItem(REDUCE_MOTION_STORAGE_KEY, String(user.reduceMotion === true));
        } catch {
          // Storage unavailable (disabled, quota, private mode): the profile stays the source of truth
        }
      }
    });
  }

  /** Persiste la préférence dans le profil (IndexedDB puis signal). Erreur propagée à l'appelant. */
  async setUserReducedMotion(enabled: boolean): Promise<void> {
    await this.userService.updateUser({ reduceMotion: enabled });
  }

  private static readCache(): boolean {
    try {
      return localStorage.getItem(REDUCE_MOTION_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  // Class on <html> (not body) so that html:not(.reduce-motion)::view-transition-* selectors work
  private applyClass(reduced: boolean): void {
    document.documentElement.classList.toggle(REDUCE_MOTION_CLASS, reduced);
  }
}
