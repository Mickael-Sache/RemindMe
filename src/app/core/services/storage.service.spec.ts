import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { BACKUP_FORMAT, BACKUP_VERSION, BackupEnvelope } from '@core/models/backup.model';
import { ActivityService } from './activity.service';
import { CategoryService } from './category.service';
import { BackupValidationError, DEFAULT_USER, StorageService } from './storage.service';
import { ThemeService } from './theme.service';
import { UserService } from './user.service';

const AVATAR_IMAGE = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';

describe('StorageService', () => {
  let service: StorageService;
  let categoryService: CategoryService;
  let activityService: ActivityService;
  let userService: UserService;
  let themeService: ThemeService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageService);
    categoryService = TestBed.inject(CategoryService);
    activityService = TestBed.inject(ActivityService);
    userService = TestBed.inject(UserService);
    themeService = TestBed.inject(ThemeService);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.classList.remove('theme-light', 'theme-dark');
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  async function seed(): Promise<void> {
    await service.initializeDefaults();
    const [firstCategory] = await remindmeDB.categories.toArray();
    await remindmeDB.activities.bulkAdd([
      {
        categoryId: firstCategory.id!,
        title: 'Aspirateur',
        description: 'Salon',
        lastDoneAt: '2026-01-10',
        lastMarkedDoneAt: '2026-01-10',
        cycleInDays: 7,
      },
      {
        categoryId: firstCategory.id!,
        title: 'Vitres',
        lastDoneAt: '2026-01-05T08:30:00.000Z',
        cycleInDays: 30,
      },
    ]);
  }

  async function counts(): Promise<[number, number, number]> {
    return [
      await remindmeDB.categories.count(),
      await remindmeDB.activities.count(),
      await remindmeDB.users.count(),
    ];
  }

  describe('initializeDefaults', () => {
    it('crée 7 catégories et le profil par défaut sur une base vide', async () => {
      await service.initializeDefaults();
      expect(await counts()).toEqual([7, 0, 1]);
      const [user] = await remindmeDB.users.toArray();
      expect(user).toMatchObject(DEFAULT_USER);
    });

    it('est idempotent', async () => {
      await service.initializeDefaults();
      await service.initializeDefaults();
      expect(await counts()).toEqual([7, 0, 1]);
    });
  });

  describe('exportToJson', () => {
    it('produit une enveloppe avec format, version et exportedAt', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-03-04T10:00:00.000Z'));
      try {
        await seed();
        const parsed = JSON.parse(await service.exportToJson()) as BackupEnvelope;
        expect(parsed.format).toBe(BACKUP_FORMAT);
        expect(parsed.version).toBe(BACKUP_VERSION);
        expect(parsed.exportedAt).toBe('2026-03-04T10:00:00.000Z');
        expect(parsed.categories).toHaveLength(7);
        expect(parsed.activities).toHaveLength(2);
        expect(parsed.users).toHaveLength(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('exporte une base vide', async () => {
      const parsed = JSON.parse(await service.exportToJson()) as BackupEnvelope;
      expect(parsed.categories).toEqual([]);
      expect(parsed.activities).toEqual([]);
      expect(parsed.users).toEqual([]);
    });
  });

  describe('importFromJson', () => {
    it('round-trip export -> import -> export sans perte (ids et avatar image)', async () => {
      await seed();
      await userService.getUser();
      await userService.updateProfile('Alice', AVATAR_IMAGE);

      const first = JSON.parse(await service.exportToJson()) as BackupEnvelope;
      expect(first.users[0].avatar).toBe(AVATAR_IMAGE);

      // Modify the database so that the import has to restore the state
      await remindmeDB.activities.clear();
      await remindmeDB.categories.clear();

      const result = await service.importFromJson(JSON.stringify(first));
      expect(result).toEqual({ defaultProfileCreated: false });

      const second = JSON.parse(await service.exportToJson()) as BackupEnvelope;
      expect(second.categories).toEqual(first.categories);
      expect(second.activities).toEqual(first.activities);
      expect(second.users).toEqual(first.users);
      expect(second.users[0].id).toBe(first.users[0].id);
    });

    it('round-trip conserve reduceMotion (true puis false)', async () => {
      await seed();
      await userService.getUser();

      for (const value of [true, false]) {
        await userService.updateUser({ reduceMotion: value });
        const first = JSON.parse(await service.exportToJson()) as BackupEnvelope;
        expect(first.users[0].reduceMotion).toBe(value);

        await remindmeDB.users.clear();
        await service.importFromJson(JSON.stringify(first));

        const second = JSON.parse(await service.exportToJson()) as BackupEnvelope;
        expect(second.users).toEqual(first.users);
        expect((await remindmeDB.users.toArray())[0].reduceMotion).toBe(value);
        expect(userService.currentUser()?.reduceMotion).toBe(value);
      }
    });

    it("import d'un ancien fichier sans reduceMotion : accepté, champ non ajouté", async () => {
      const old = {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        exportedAt: '2026-01-01T00:00:00.000Z',
        categories: [],
        activities: [],
        users: [{ id: 2, name: 'Bob', avatar: '🙂', theme: 'dark', notificationsEnabled: false }],
      };
      await expect(service.importFromJson(JSON.stringify(old))).resolves.toEqual({
        defaultProfileCreated: false,
      });
      const [stored] = await remindmeDB.users.toArray();
      expect(stored).not.toHaveProperty('reduceMotion');
    });

    it('reduceMotion invalide : import rejeté sans écriture', async () => {
      await seed();
      const before = await counts();
      const bad = {
        categories: [],
        activities: [],
        users: [
          {
            id: 1,
            name: 'Bob',
            avatar: '🙂',
            theme: 'dark',
            notificationsEnabled: false,
            reduceMotion: 'oui',
          },
        ],
      };
      await expect(service.importFromJson(JSON.stringify(bad))).rejects.toBeInstanceOf(
        BackupValidationError
      );
      expect(await counts()).toEqual(before);
    });

    it('accepte le format legacy', async () => {
      const legacy = {
        categories: [{ id: 5, name: 'Cat', icon: 'home', color: 'red', order: 1 }],
        activities: [
          { id: 9, categoryId: 5, title: 'A', lastDoneAt: '2026-01-01', cycleInDays: 3 },
        ],
        users: [{ id: 4, name: 'Bob', avatar: '🙂', theme: 'light', notificationsEnabled: true }],
      };
      const result = await service.importFromJson(JSON.stringify(legacy));
      expect(result.defaultProfileCreated).toBe(false);
      expect(await remindmeDB.categories.toArray()).toEqual(legacy.categories);
      expect(await remindmeDB.activities.toArray()).toEqual(legacy.activities);
      expect(await remindmeDB.users.toArray()).toEqual(legacy.users);
    });

    it('remplace les données existantes', async () => {
      await seed();
      const backup = {
        categories: [{ id: 1, name: 'Seule', icon: 'home', color: 'red' }],
        activities: [],
        users: [],
      };
      await service.importFromJson(JSON.stringify(backup));
      expect(await remindmeDB.categories.count()).toBe(1);
      expect(await remindmeDB.activities.count()).toBe(0);
    });

    it('sans profil : crée le profil par défaut et signale defaultProfileCreated', async () => {
      const result = await service.importFromJson(
        JSON.stringify({ categories: [], activities: [], users: [] })
      );
      expect(result).toEqual({ defaultProfileCreated: true });
      const users = await remindmeDB.users.toArray();
      expect(users).toHaveLength(1);
      expect(users[0]).toMatchObject(DEFAULT_USER);
    });

    it('recharge les signaux et applique le thème du profil importé', async () => {
      const backup = {
        categories: [{ id: 1, name: 'Seule', icon: 'home', color: 'red', order: 1 }],
        activities: [
          { id: 1, categoryId: 1, title: 'A', lastDoneAt: '2026-01-01', cycleInDays: 2 },
        ],
        users: [{ id: 3, name: 'Bob', avatar: '🙂', theme: 'light', notificationsEnabled: false }],
      };
      await service.importFromJson(JSON.stringify(backup));
      expect(categoryService.categories()).toHaveLength(1);
      expect(activityService.activities()).toHaveLength(1);
      expect(userService.currentUser()?.name).toBe('Bob');
      expect(themeService.currentTheme()).toBe('light');
      expect(document.body.classList.contains('theme-light')).toBe(true);
    });

    it('une catégorie importée sans order apparaît dans le signal', async () => {
      const backup = {
        categories: [{ id: 1, name: 'Seule', icon: 'home', color: 'red' }],
        activities: [],
        users: [],
      };
      await service.importFromJson(JSON.stringify(backup));
      expect(await remindmeDB.categories.count()).toBe(1);
      expect(categoryService.categories()).toHaveLength(1);
    });

    it.each([
      ['JSON illisible', '{oops'],
      [
        'version future',
        JSON.stringify({
          format: BACKUP_FORMAT,
          version: 99,
          categories: [],
          activities: [],
          users: [],
        }),
      ],
      ['tableau manquant', JSON.stringify({ categories: [], activities: [] })],
      [
        'activité invalide',
        JSON.stringify({
          categories: [{ id: 1, name: 'C', icon: 'i', color: 'c' }],
          activities: [
            { id: 1, categoryId: 1, title: 'A', lastDoneAt: '2026-01-01', cycleInDays: 0 },
          ],
          users: [],
        }),
      ],
      [
        'plusieurs profils',
        JSON.stringify({
          categories: [],
          activities: [],
          users: [
            { id: 1, name: 'A', avatar: '😊', theme: 'dark', notificationsEnabled: false },
            { id: 2, name: 'B', avatar: '😊', theme: 'dark', notificationsEnabled: false },
          ],
        }),
      ],
    ])('rejette un import invalide sans écrire (%s)', async (_label, json) => {
      await seed();
      const before = {
        categories: await remindmeDB.categories.toArray(),
        activities: await remindmeDB.activities.toArray(),
        users: await remindmeDB.users.toArray(),
      };
      const clearSpy = vi.spyOn(remindmeDB.categories, 'clear');
      const bulkAddSpy = vi.spyOn(remindmeDB.categories, 'bulkAdd');

      await expect(service.importFromJson(json)).rejects.toBeInstanceOf(BackupValidationError);

      expect(clearSpy).not.toHaveBeenCalled();
      expect(bulkAddSpy).not.toHaveBeenCalled();
      expect({
        categories: await remindmeDB.categories.toArray(),
        activities: await remindmeDB.activities.toArray(),
        users: await remindmeDB.users.toArray(),
      }).toEqual(before);
    });

    it("l'erreur de validation expose la liste des messages", async () => {
      const json = JSON.stringify({
        categories: [],
        activities: [],
        users: [
          { id: 1, name: 'A', avatar: '😊', theme: 'dark', notificationsEnabled: false },
          { id: 2, name: 'B', avatar: '😊', theme: 'dark', notificationsEnabled: false },
        ],
      });
      const error = await service.importFromJson(json).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(BackupValidationError);
      expect((error as BackupValidationError).errors).toContain(
        'Fichier invalide : plusieurs profils trouvés'
      );
    });

    it('annule tout (rollback) si une écriture échoue dans la transaction', async () => {
      await seed();
      const before = await counts();
      vi.spyOn(remindmeDB.activities, 'bulkAdd').mockRejectedValue(new Error('boom'));

      const json = JSON.stringify({
        categories: [{ id: 1, name: 'Seule', icon: 'home', color: 'red' }],
        activities: [
          { id: 1, categoryId: 1, title: 'A', lastDoneAt: '2026-01-01', cycleInDays: 2 },
        ],
        users: [],
      });
      await expect(service.importFromJson(json)).rejects.toThrow();
      expect(await counts()).toEqual(before);
    });
  });

  describe('clearAll', () => {
    it('vide les 3 tables', async () => {
      await seed();
      await service.clearAll();
      expect(await counts()).toEqual([0, 0, 0]);
    });

    it('fonctionne sur une base déjà vide', async () => {
      await service.clearAll();
      expect(await counts()).toEqual([0, 0, 0]);
    });
  });

  describe('resetToDefaults', () => {
    it('recrée catégories et profil par défaut, sans activité', async () => {
      await seed();
      await service.resetToDefaults();
      expect(await counts()).toEqual([7, 0, 1]);
      const [user] = await remindmeDB.users.toArray();
      expect(user).toMatchObject(DEFAULT_USER);
    });

    it('efface le thème stocké puis applique le thème par défaut', async () => {
      localStorage.setItem('remindme-theme', 'light');
      themeService.applyTheme('light');
      const clearSpy = vi.spyOn(themeService, 'clearStoredTheme');
      const removeSpy = vi.spyOn(Storage.prototype, 'removeItem');

      await seed();
      await service.resetToDefaults();

      expect(clearSpy).toHaveBeenCalledTimes(1);
      expect(removeSpy).toHaveBeenCalledWith('remindme-theme');
      expect(localStorage.getItem('remindme-theme')).toBe('dark');
      expect(themeService.currentTheme()).toBe('dark');
      expect(document.body.classList.contains('theme-dark')).toBe(true);
      expect(document.body.classList.contains('theme-light')).toBe(false);
    });

    it('recharge les signaux', async () => {
      await seed();
      await categoryService.loadAll();
      await activityService.loadAll();
      expect(activityService.activities()).toHaveLength(2);

      await service.resetToDefaults();

      expect(categoryService.categories()).toHaveLength(7);
      expect(activityService.activities()).toEqual([]);
      expect(userService.currentUser()).toMatchObject(DEFAULT_USER);
    });
  });
});
