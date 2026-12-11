import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DebugElement, computed, signal } from '@angular/core';
import { MatSlideToggle, MatSlideToggleChange } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { By } from '@angular/platform-browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { User } from '@core/models/user.model';
import { MotionService } from '@core/services/motion.service';
import { NotificationService } from '@core/services/notification.service';
import { Theme, ThemeService } from '@core/services/theme.service';
import { UserService } from '@core/services/user.service';
import { PreferencesSection } from './preferences-section';

type Permission = NotificationPermission | 'unsupported';

const STORED_USER: User = {
  id: 1,
  name: 'Alice',
  avatar: '🦊',
  theme: 'light',
  notificationsEnabled: false,
};

function toggleEvent(checked: boolean): MatSlideToggleChange {
  return { checked, source: { checked } } as unknown as MatSlideToggleChange;
}

describe('PreferencesSection', () => {
  let fixture: ComponentFixture<PreferencesSection>;
  let component: PreferencesSection;
  let currentTheme: ReturnType<typeof signal<Theme>>;
  let currentUser: ReturnType<typeof signal<User | null>>;
  let setTheme: ReturnType<typeof vi.fn>;
  let updateUser: ReturnType<typeof vi.fn>;
  let snackOpen: ReturnType<typeof vi.fn>;
  let supported: boolean;
  let permission: Permission;
  let requestResult: boolean;
  let requestPermission: ReturnType<typeof vi.fn>;
  let systemReduced: ReturnType<typeof signal<boolean>>;
  let userReduced: ReturnType<typeof signal<boolean>>;
  let setUserReducedMotion: ReturnType<typeof vi.fn>;

  async function setup(): Promise<void> {
    currentTheme = signal<Theme>('light');
    currentUser = signal<User | null>({ ...STORED_USER });
    setTheme = vi.fn().mockResolvedValue(undefined);
    updateUser = vi.fn().mockResolvedValue(undefined);
    snackOpen = vi.fn();
    systemReduced = signal(false);
    userReduced = signal(false);
    setUserReducedMotion = vi.fn().mockResolvedValue(undefined);
    requestPermission = vi.fn(async () => {
      permission = requestResult ? 'granted' : 'denied';
      return requestResult;
    });

    await TestBed.configureTestingModule({
      imports: [PreferencesSection],
      providers: [
        { provide: ThemeService, useValue: { currentTheme, setTheme } },
        {
          provide: NotificationService,
          useValue: {
            isSupported: () => supported,
            permissionState: () => permission,
            requestPermission,
          },
        },
        {
          provide: MotionService,
          useValue: {
            reducedMotion: computed(() => systemReduced() || userReduced()),
            systemReducedMotion: systemReduced.asReadonly(),
            setUserReducedMotion,
          },
        },
        { provide: UserService, useValue: { currentUser: currentUser.asReadonly(), updateUser } },
        { provide: MatSnackBar, useValue: { open: snackOpen } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PreferencesSection);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(() => {
    supported = true;
    permission = 'default';
    requestResult = true;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  describe('thème', () => {
    beforeEach(setup);

    it('reflète le thème courant dans le toggle', async () => {
      expect(component.isDark()).toBe(false);
      currentTheme.set('dark');
      fixture.detectChanges();
      await fixture.whenStable();
      expect(component.isDark()).toBe(true);
      const toggles = fixture.debugElement.queryAll(By.directive(MatSlideToggle));
      expect((toggles[0].componentInstance as MatSlideToggle).checked).toBe(true);
    });

    it('toggle activé : setTheme("dark")', async () => {
      await component.onThemeToggle(toggleEvent(true));
      expect(setTheme).toHaveBeenCalledWith('dark');
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('toggle désactivé : setTheme("light")', async () => {
      await component.onThemeToggle(toggleEvent(false));
      expect(setTheme).toHaveBeenCalledWith('light');
    });

    it('erreur de persistance : snackbar', async () => {
      setTheme.mockRejectedValue(new Error('Dexie'));
      await component.onThemeToggle(toggleEvent(true));
      expect(snackOpen).toHaveBeenCalledWith(
        'Erreur lors de la sauvegarde du thème.',
        'OK',
        expect.anything()
      );
    });
  });

  describe('notifications : initialisation', () => {
    it("n'appelle jamais requestPermission à l'initialisation (permission default)", async () => {
      await setup();
      expect(requestPermission).not.toHaveBeenCalled();
      expect(component.notificationsOn()).toBe(false);
    });

    it("n'appelle jamais requestPermission à l'initialisation (non supporté, denied, granted)", async () => {
      for (const initial of ['unsupported', 'denied', 'granted'] as const) {
        TestBed.resetTestingModule();
        permission = initial;
        supported = initial !== 'unsupported';
        await setup();
        expect(requestPermission).not.toHaveBeenCalled();
      }
    });

    it('lit la permission de façon passive : état off sans préférence même si granted', async () => {
      permission = 'granted';
      await setup();
      expect(component.permission()).toBe('granted');
      expect(component.notificationsOn()).toBe(false);
    });

    it('état on si préférence activée ET permission granted', async () => {
      permission = 'granted';
      await setup();
      currentUser.set({ ...STORED_USER, notificationsEnabled: true });
      expect(component.notificationsOn()).toBe(true);
    });

    it('état off si préférence activée mais permission révoquée (denied)', async () => {
      permission = 'denied';
      await setup();
      currentUser.set({ ...STORED_USER, notificationsEnabled: true });
      expect(component.notificationsOn()).toBe(false);
    });

    it('état off sans profil chargé', async () => {
      permission = 'granted';
      await setup();
      currentUser.set(null);
      expect(component.notificationsOn()).toBe(false);
    });
  });

  describe('notifications : activation', () => {
    beforeEach(setup);

    it('non supporté : pas de requestPermission, toggle off, snackbar', async () => {
      supported = false;
      permission = 'unsupported';
      const event = toggleEvent(true);

      await component.onNotificationsToggle(event);

      expect(requestPermission).not.toHaveBeenCalled();
      expect(updateUser).not.toHaveBeenCalled();
      expect(event.source.checked).toBe(false);
      expect(snackOpen).toHaveBeenCalledWith(
        'Les notifications ne sont pas prises en charge par ce navigateur.',
        'OK',
        expect.anything()
      );
    });

    it('denied préalable : pas de requestPermission, toggle off, snackbar', async () => {
      permission = 'denied';
      const event = toggleEvent(true);

      await component.onNotificationsToggle(event);

      expect(requestPermission).not.toHaveBeenCalled();
      expect(updateUser).not.toHaveBeenCalled();
      expect(event.source.checked).toBe(false);
      expect(component.permission()).toBe('denied');
      expect(snackOpen).toHaveBeenCalledWith(
        'Notifications bloquées : autorisez-les dans les paramètres du navigateur.',
        'OK',
        expect.anything()
      );
    });

    it('refus utilisateur : toggle off, snackbar, aucune écriture', async () => {
      requestResult = false;
      const event = toggleEvent(true);

      await component.onNotificationsToggle(event);

      expect(requestPermission).toHaveBeenCalledTimes(1);
      expect(updateUser).not.toHaveBeenCalled();
      expect(event.source.checked).toBe(false);
      expect(component.permission()).toBe('denied');
      expect(snackOpen).toHaveBeenCalledWith('Notifications refusées.', 'OK', expect.anything());
      expect(component.requesting()).toBe(false);
    });

    it('accord : updateUser({ notificationsEnabled: true }) et snackbar de succès', async () => {
      const event = toggleEvent(true);

      await component.onNotificationsToggle(event);

      expect(requestPermission).toHaveBeenCalledTimes(1);
      expect(updateUser).toHaveBeenCalledWith({ notificationsEnabled: true });
      expect(event.source.checked).toBe(true);
      expect(component.permission()).toBe('granted');
      expect(snackOpen).toHaveBeenCalledWith('Notifications activées', 'OK', expect.anything());
      expect(component.requesting()).toBe(false);
    });

    it("accord mais échec de persistance : toggle off et snackbar d'erreur", async () => {
      updateUser.mockRejectedValue(new Error('Dexie'));
      const event = toggleEvent(true);

      await component.onNotificationsToggle(event);

      expect(event.source.checked).toBe(false);
      expect(snackOpen).toHaveBeenCalledWith(
        "Erreur lors de l'activation des notifications.",
        'OK',
        expect.anything()
      );
      expect(component.requesting()).toBe(false);
    });

    it('requestPermission qui lève : toggle off, snackbar, requesting remis à false', async () => {
      requestPermission.mockRejectedValue(new Error('boom'));
      const event = toggleEvent(true);

      await component.onNotificationsToggle(event);

      expect(event.source.checked).toBe(false);
      expect(snackOpen).toHaveBeenCalledTimes(1);
      expect(component.requesting()).toBe(false);
    });

    it('le toggle est désactivé pendant la demande de permission', async () => {
      let resolve!: (v: boolean) => void;
      requestPermission.mockReturnValue(new Promise<boolean>(r => (resolve = r)));

      const pending = component.onNotificationsToggle(toggleEvent(true));
      fixture.detectChanges();
      expect(component.requesting()).toBe(true);
      const toggles = fixture.debugElement.queryAll(By.directive(MatSlideToggle));
      expect((toggles[1].componentInstance as MatSlideToggle).disabled).toBe(true);

      permission = 'granted';
      resolve(true);
      await pending;
      fixture.detectChanges();
      expect((toggles[1].componentInstance as MatSlideToggle).disabled).toBe(false);
    });
  });

  describe('notifications : désactivation', () => {
    beforeEach(setup);

    it('updateUser({ notificationsEnabled: false }) sans demander la permission', async () => {
      await component.onNotificationsToggle(toggleEvent(false));
      expect(updateUser).toHaveBeenCalledWith({ notificationsEnabled: false });
      expect(requestPermission).not.toHaveBeenCalled();
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('désactivation possible même si la permission est denied ou non supportée', async () => {
      supported = false;
      permission = 'unsupported';
      await component.onNotificationsToggle(toggleEvent(false));
      expect(updateUser).toHaveBeenCalledWith({ notificationsEnabled: false });
    });

    it('erreur de persistance : snackbar', async () => {
      updateUser.mockRejectedValue(new Error('Dexie'));
      const event = toggleEvent(false);
      await component.onNotificationsToggle(event);
      expect(event.source.checked).toBe(true);
      expect(snackOpen).toHaveBeenCalledWith(
        'Erreur lors de la sauvegarde de la préférence.',
        'OK',
        expect.anything()
      );
    });
  });

  describe('notifications : clic réel sur le toggle', () => {
    beforeEach(setup);

    function notificationsSwitch(): HTMLButtonElement {
      const toggles = fixture.debugElement.queryAll(By.directive(MatSlideToggle));
      return toggles[1].nativeElement.querySelector('button') as HTMLButtonElement;
    }

    it('denied : le clic ne déclenche aucun requestPermission et le toggle reste off', async () => {
      permission = 'denied';
      notificationsSwitch().click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(requestPermission).not.toHaveBeenCalled();
      const toggles = fixture.debugElement.queryAll(By.directive(MatSlideToggle));
      expect((toggles[1].componentInstance as MatSlideToggle).checked).toBe(false);
    });

    it('accord : le clic appelle requestPermission une fois puis persiste', async () => {
      notificationsSwitch().click();
      await fixture.whenStable();

      expect(requestPermission).toHaveBeenCalledTimes(1);
      expect(updateUser).toHaveBeenCalledWith({ notificationsEnabled: true });
    });
  });

  describe('réduction des animations', () => {
    beforeEach(setup);

    function motionToggleDebug(): DebugElement {
      const found = fixture.debugElement
        .queryAll(By.directive(MatSlideToggle))
        .find(t =>
          (t.nativeElement as HTMLElement).textContent?.includes('Réduire les animations')
        );
      expect(found).toBeDefined();
      return found!;
    }

    function motionToggle(): MatSlideToggle {
      return motionToggleDebug().componentInstance as MatSlideToggle;
    }

    function hint(): HTMLElement | null {
      return fixture.nativeElement.querySelector('#reduce-motion-hint');
    }

    it('affiche le toggle « Réduire les animations » parmi les toggles', () => {
      expect(fixture.debugElement.queryAll(By.directive(MatSlideToggle)).length).toBeGreaterThan(1);
      expect(motionToggle()).toBeDefined();
    });

    it('toggle décoché et actif par défaut, sans message', () => {
      expect(motionToggle().checked).toBe(false);
      expect(motionToggle().disabled).toBe(false);
      expect(hint()).toBeNull();
    });

    it('reflète la préférence utilisateur dans le toggle', async () => {
      userReduced.set(true);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(motionToggle().checked).toBe(true);
      expect(motionToggle().disabled).toBe(false);
    });

    it('toggle activé : setUserReducedMotion(true)', async () => {
      setUserReducedMotion.mockImplementation(async (enabled: boolean) => userReduced.set(enabled));
      const event = toggleEvent(true);
      await component.onReduceMotionToggle(event);
      expect(setUserReducedMotion).toHaveBeenCalledWith(true);
      expect(event.source.checked).toBe(true);
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('toggle désactivé : setUserReducedMotion(false)', async () => {
      await component.onReduceMotionToggle(toggleEvent(false));
      expect(setUserReducedMotion).toHaveBeenCalledWith(false);
    });

    it('clic réel sur le toggle : appelle setUserReducedMotion(true)', async () => {
      const button = motionToggleDebug().nativeElement.querySelector('button') as HTMLButtonElement;
      button.click();
      await fixture.whenStable();
      expect(setUserReducedMotion).toHaveBeenCalledWith(true);
    });

    it('aucun profil chargé (mise à jour sans effet) : toggle resynchronisé sur l’état effectif', async () => {
      currentUser.set(null);
      const event = toggleEvent(true);
      await component.onReduceMotionToggle(event);
      expect(setUserReducedMotion).toHaveBeenCalledWith(true);
      expect(event.source.checked).toBe(false);
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('erreur de sauvegarde : toggle resynchronisé et snackbar', async () => {
      setUserReducedMotion.mockRejectedValue(new Error('Dexie'));
      const event = toggleEvent(true);
      await component.onReduceMotionToggle(event);
      expect(event.source.checked).toBe(false);
      expect(snackOpen).toHaveBeenCalledWith(
        'Erreur lors de la sauvegarde de la préférence.',
        'OK',
        expect.anything()
      );
    });

    it('réglage système reduce : toggle coché, désactivé, message affiché et référencé', async () => {
      systemReduced.set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(motionToggle().checked).toBe(true);
      expect(motionToggle().disabled).toBe(true);
      expect(motionToggle().disabledInteractive).toBe(true);
      const message = hint();
      expect(message).not.toBeNull();
      expect(message!.textContent).toContain('prioritaire');
      const toggleHost = motionToggleDebug().nativeElement as HTMLElement;
      expect(toggleHost.querySelector('button')!.getAttribute('aria-describedby')).toBe(
        'reduce-motion-hint'
      );
    });

    it('réglage système retiré : message masqué, toggle de nouveau actif', async () => {
      systemReduced.set(true);
      fixture.detectChanges();
      systemReduced.set(false);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(hint()).toBeNull();
      expect(motionToggle().disabled).toBe(false);
      expect(motionToggle().checked).toBe(false);
    });
  });
});
