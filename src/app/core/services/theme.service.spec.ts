import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { ThemeService } from './theme.service';
import { UserService } from './user.service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    localStorage.clear();
    document.body.classList.remove('theme-light', 'theme-dark');
    TestBed.configureTestingModule({});
    service = TestBed.inject(ThemeService);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.classList.remove('theme-light', 'theme-dark');
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('applyTheme', () => {
    it('applique classe, signal et localStorage', () => {
      service.applyTheme('dark');
      expect(service.currentTheme()).toBe('dark');
      expect(document.body.classList.contains('theme-dark')).toBe(true);
      expect(document.body.classList.contains('theme-light')).toBe(false);
      expect(localStorage.getItem('remindme-theme')).toBe('dark');

      service.applyTheme('light');
      expect(service.currentTheme()).toBe('light');
      expect(document.body.classList.contains('theme-light')).toBe(true);
      expect(document.body.classList.contains('theme-dark')).toBe(false);
      expect(localStorage.getItem('remindme-theme')).toBe('light');
    });

    it("n'écrit rien en base", async () => {
      const addSpy = vi.spyOn(remindmeDB.users, 'add');
      const updateSpy = vi.spyOn(remindmeDB.users, 'update');
      service.applyTheme('dark');
      expect(addSpy).not.toHaveBeenCalled();
      expect(updateSpy).not.toHaveBeenCalled();
      expect(await remindmeDB.users.count()).toBe(0);
    });
  });

  describe('clearStoredTheme', () => {
    it('supprime la clé localStorage', () => {
      localStorage.setItem('remindme-theme', 'dark');
      service.clearStoredTheme();
      expect(localStorage.getItem('remindme-theme')).toBeNull();
    });

    it('ne touche pas au thème courant ni aux autres clés', () => {
      service.applyTheme('dark');
      localStorage.setItem('autre', 'x');
      service.clearStoredTheme();
      expect(service.currentTheme()).toBe('dark');
      expect(document.body.classList.contains('theme-dark')).toBe(true);
      expect(localStorage.getItem('autre')).toBe('x');
    });

    it('est sans effet si la clé est absente', () => {
      expect(() => service.clearStoredTheme()).not.toThrow();
    });
  });

  describe('setTheme / toggleTheme (persistance User.theme)', () => {
    let userService: UserService;
    let userId: number;

    beforeEach(async () => {
      userService = TestBed.inject(UserService);
      userId = await remindmeDB.users.add({
        name: 'Alice',
        avatar: '😊',
        theme: 'light',
        notificationsEnabled: false,
      });
      await userService.getUser();
    });

    it('setTheme applique classe, signal, localStorage puis écrit User.theme en base', async () => {
      await service.setTheme('dark');

      expect(service.currentTheme()).toBe('dark');
      expect(document.body.classList.contains('theme-dark')).toBe(true);
      expect(localStorage.getItem('remindme-theme')).toBe('dark');
      expect((await remindmeDB.users.get(userId))?.theme).toBe('dark');
      expect(userService.currentUser()?.theme).toBe('dark');
    });

    it('applique le thème visuel avant la fin de la persistance', async () => {
      let release!: () => void;
      vi.spyOn(userService, 'updateUser').mockReturnValue(new Promise<void>(r => (release = r)));

      const pending = service.setTheme('dark');
      expect(service.currentTheme()).toBe('dark');
      expect(document.body.classList.contains('theme-dark')).toBe(true);

      release();
      await pending;
    });

    it('toggleTheme inverse le thème et persiste, dans les deux sens', async () => {
      expect(service.currentTheme()).toBe('light');

      await service.toggleTheme();
      expect(service.currentTheme()).toBe('dark');
      expect((await remindmeDB.users.get(userId))?.theme).toBe('dark');

      await service.toggleTheme();
      expect(service.currentTheme()).toBe('light');
      expect((await remindmeDB.users.get(userId))?.theme).toBe('light');
      expect(document.body.classList.contains('theme-light')).toBe(true);
    });

    it("setTheme est un no-op côté base si aucun profil n'existe, sans erreur", async () => {
      await remindmeDB.users.clear();
      userService.resetState();

      await expect(service.setTheme('dark')).resolves.toBeUndefined();
      expect(service.currentTheme()).toBe('dark');
      expect(await remindmeDB.users.count()).toBe(0);
    });

    it('erreur de persistance propagée, thème visuel quand même appliqué', async () => {
      vi.spyOn(userService, 'updateUser').mockRejectedValue(new Error('Dexie KO'));

      await expect(service.setTheme('dark')).rejects.toThrow('Dexie KO');
      expect(service.currentTheme()).toBe('dark');
      expect(document.body.classList.contains('theme-dark')).toBe(true);
      expect(localStorage.getItem('remindme-theme')).toBe('dark');
    });

    it('erreur propagée aussi par toggleTheme', async () => {
      vi.spyOn(userService, 'updateUser').mockRejectedValue(new Error('Dexie KO'));
      await expect(service.toggleTheme()).rejects.toThrow('Dexie KO');
      expect(service.currentTheme()).toBe('dark');
    });
  });

  describe('applyStoredTheme', () => {
    it('reprend le thème stocké', () => {
      localStorage.setItem('remindme-theme', 'dark');
      service.applyStoredTheme();
      expect(service.currentTheme()).toBe('dark');
    });

    it('retombe sur la préférence système (light dans le setup) sans valeur stockée', () => {
      service.applyStoredTheme();
      expect(service.currentTheme()).toBe('light');
      expect(document.body.classList.contains('theme-light')).toBe(true);
    });
  });
});
