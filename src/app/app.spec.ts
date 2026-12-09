import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { StorageService } from '@core/services/storage.service';
import { ThemeService } from '@core/services/theme.service';
import { UserService } from '@core/services/user.service';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  it('should create the app', () => {
    const app = TestBed.runInInjectionContext(() => new App());
    expect(app).toBeTruthy();
  });

  describe('ngOnInit', () => {
    it('appelle getUser() après la fin de initializeDefaults()', async () => {
      const storage = TestBed.inject(StorageService);
      const users = TestBed.inject(UserService);
      let release!: () => void;
      const initializeDefaults = vi
        .spyOn(storage, 'initializeDefaults')
        .mockReturnValue(new Promise<void>(r => (release = r)));
      const getUser = vi.spyOn(users, 'getUser').mockResolvedValue(undefined);
      const applyStoredTheme = vi.spyOn(TestBed.inject(ThemeService), 'applyStoredTheme');

      const app = TestBed.runInInjectionContext(() => new App());
      const pending = app.ngOnInit();

      expect(applyStoredTheme).toHaveBeenCalledTimes(1);
      expect(initializeDefaults).toHaveBeenCalledTimes(1);
      expect(getUser).not.toHaveBeenCalled();

      release();
      await pending;

      expect(getUser).toHaveBeenCalledTimes(1);
      expect(initializeDefaults.mock.invocationCallOrder[0]).toBeLessThan(
        getUser.mock.invocationCallOrder[0]
      );
    });

    it('charge réellement le profil créé par initializeDefaults', async () => {
      const users = TestBed.inject(UserService);
      const app = TestBed.runInInjectionContext(() => new App());

      await app.ngOnInit();

      expect(users.currentUser()).not.toBeNull();
      expect(users.currentUser()?.name).toBe('Utilisateur');
    });

    it("n'appelle pas getUser() si initializeDefaults() échoue, et affiche un snackbar", async () => {
      const storage = TestBed.inject(StorageService);
      const users = TestBed.inject(UserService);
      vi.spyOn(storage, 'initializeDefaults').mockRejectedValue(new Error('Dexie KO'));
      const getUser = vi.spyOn(users, 'getUser');
      const open = vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockImplementation(() => null!);

      const app = TestBed.runInInjectionContext(() => new App());
      await expect(app.ngOnInit()).resolves.toBeUndefined();

      expect(getUser).not.toHaveBeenCalled();
      expect(open).toHaveBeenCalledWith('Impossible de charger vos données.', 'OK', {
        duration: 5000,
      });
    });

    it('affiche un snackbar si getUser() échoue', async () => {
      const users = TestBed.inject(UserService);
      vi.spyOn(users, 'getUser').mockRejectedValue(new Error('Dexie KO'));
      const open = vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockImplementation(() => null!);

      const app = TestBed.runInInjectionContext(() => new App());
      await expect(app.ngOnInit()).resolves.toBeUndefined();

      expect(open).toHaveBeenCalledTimes(1);
    });
  });
});
