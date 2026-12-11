import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { MotionService } from './motion.service';
import { UserService } from './user.service';

const STORAGE_KEY = 'remindme-reduce-motion';
const CLASS_NAME = 'reduce-motion';

interface FakeMediaQueryList {
  matches: boolean;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
}

describe('MotionService', () => {
  let mediaQuery: FakeMediaQueryList;
  let changeListener: ((event: { matches: boolean }) => void) | undefined;

  function mockSystem(matches: boolean): void {
    changeListener = undefined;
    mediaQuery = {
      matches,
      addEventListener: vi.fn((_type: string, listener: (e: { matches: boolean }) => void) => {
        changeListener = listener;
      }),
      removeEventListener: vi.fn(),
    };
    vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery as unknown as MediaQueryList);
  }

  function createService(): MotionService {
    return TestBed.inject(MotionService);
  }

  async function addUser(reduceMotion?: boolean): Promise<UserService> {
    const userService = TestBed.inject(UserService);
    await remindmeDB.users.add({
      name: 'Alice',
      avatar: '😊',
      theme: 'light',
      notificationsEnabled: false,
      ...(reduceMotion === undefined ? {} : { reduceMotion }),
    });
    await userService.getUser();
    return userService;
  }

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove(CLASS_NAME);
    mockSystem(false);
    TestBed.configureTestingModule({});
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove(CLASS_NAME);
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  describe('état effectif (système OU utilisateur)', () => {
    it('système reduce + utilisateur false : réduit (priorité système)', async () => {
      mockSystem(true);
      const service = createService();
      await addUser(false);

      expect(service.systemReducedMotion()).toBe(true);
      expect(service.userReducedMotion()).toBe(false);
      expect(service.reducedMotion()).toBe(true);
    });

    it('système non + utilisateur true : réduit', async () => {
      const service = createService();
      await addUser(true);

      expect(service.systemReducedMotion()).toBe(false);
      expect(service.userReducedMotion()).toBe(true);
      expect(service.reducedMotion()).toBe(true);
    });

    it('les deux non : non réduit', async () => {
      const service = createService();
      await addUser(false);

      expect(service.reducedMotion()).toBe(false);
    });

    it('reduceMotion absent du profil : non réduit', async () => {
      const service = createService();
      await addUser();

      expect(service.userReducedMotion()).toBe(false);
      expect(service.reducedMotion()).toBe(false);
    });

    it('événement change du MediaQueryList : systemReducedMotion mis à jour en direct', async () => {
      const service = createService();
      await addUser(false);
      expect(mediaQuery.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

      changeListener!({ matches: true });
      expect(service.systemReducedMotion()).toBe(true);
      expect(service.reducedMotion()).toBe(true);

      changeListener!({ matches: false });
      expect(service.systemReducedMotion()).toBe(false);
      expect(service.reducedMotion()).toBe(false);
    });

    it('la préférence utilisateur redevient effective quand le réglage système est retiré', async () => {
      mockSystem(true);
      const service = createService();
      await addUser(true);

      changeListener!({ matches: false });
      expect(service.reducedMotion()).toBe(true);
    });

    it("retire l'écouteur change à la destruction", () => {
      createService();
      TestBed.resetTestingModule();
      expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', changeListener);
    });
  });

  describe('classe reduce-motion sur <html>', () => {
    const html = (): DOMTokenList => document.documentElement.classList;

    it('absente quand non réduit, appliquée de façon synchrone dès la création', () => {
      createService();
      expect(html().contains(CLASS_NAME)).toBe(false);
    });

    it('présente dès la création si le système réduit', () => {
      mockSystem(true);
      createService();
      expect(html().contains(CLASS_NAME)).toBe(true);
    });

    it('présente dès la création si le cache localStorage vaut true (profil non chargé)', () => {
      localStorage.setItem(STORAGE_KEY, 'true');
      createService();
      expect(html().contains(CLASS_NAME)).toBe(true);
    });

    it("suit les changements d'état", async () => {
      const service = createService();
      await addUser(false);
      TestBed.tick();
      expect(html().contains(CLASS_NAME)).toBe(false);

      await service.setUserReducedMotion(true);
      TestBed.tick();
      expect(html().contains(CLASS_NAME)).toBe(true);

      await service.setUserReducedMotion(false);
      TestBed.tick();
      expect(html().contains(CLASS_NAME)).toBe(false);

      changeListener!({ matches: true });
      TestBed.tick();
      expect(html().contains(CLASS_NAME)).toBe(true);
    });
  });

  describe('cache localStorage', () => {
    it('profil non chargé : utilise la valeur du cache', () => {
      localStorage.setItem(STORAGE_KEY, 'true');
      const service = createService();
      expect(service.userReducedMotion()).toBe(true);
      expect(service.reducedMotion()).toBe(true);
    });

    it('profil non chargé et cache absent : non réduit', () => {
      expect(createService().userReducedMotion()).toBe(false);
    });

    it('profil chargé : la valeur du profil prime sur le cache, qui est réécrit', async () => {
      localStorage.setItem(STORAGE_KEY, 'true');
      const service = createService();
      await addUser(false);
      TestBed.tick();

      expect(service.userReducedMotion()).toBe(false);
      expect(localStorage.getItem(STORAGE_KEY)).toBe('false');
    });

    it('profil sans reduceMotion : cache réécrit à false', async () => {
      localStorage.setItem(STORAGE_KEY, 'true');
      createService();
      await addUser();
      TestBed.tick();

      expect(localStorage.getItem(STORAGE_KEY)).toBe('false');
    });

    it('profil avec reduceMotion true : cache réécrit à true', async () => {
      createService();
      await addUser(true);
      TestBed.tick();

      expect(localStorage.getItem(STORAGE_KEY)).toBe('true');
    });

    it("n'écrit pas le cache tant que le profil n'est pas chargé", () => {
      createService();
      TestBed.tick();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });

  describe('localStorage indisponible', () => {
    it('lecture qui lève : pas d’exception, cache considéré à false', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('SecurityError');
      });
      const service = createService();
      expect(service.userReducedMotion()).toBe(false);
      expect(service.reducedMotion()).toBe(false);
      expect(document.documentElement.classList.contains(CLASS_NAME)).toBe(false);
    });

    it('écriture qui lève : pas d’exception, le profil reste la source de vérité', async () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });
      const service = createService();
      await addUser(true);

      expect(() => TestBed.tick()).not.toThrow();
      expect(service.userReducedMotion()).toBe(true);
      expect(service.reducedMotion()).toBe(true);
    });
  });

  describe('setUserReducedMotion', () => {
    it('persiste dans le profil en base, met à jour le signal et le cache', async () => {
      const service = createService();
      const userService = await addUser(false);

      await service.setUserReducedMotion(true);
      TestBed.tick();

      const [stored] = await remindmeDB.users.toArray();
      expect(stored.reduceMotion).toBe(true);
      expect(userService.currentUser()?.reduceMotion).toBe(true);
      expect(service.userReducedMotion()).toBe(true);
      expect(localStorage.getItem(STORAGE_KEY)).toBe('true');
    });

    it('peut repasser à false', async () => {
      const service = createService();
      await addUser(true);

      await service.setUserReducedMotion(false);

      const [stored] = await remindmeDB.users.toArray();
      expect(stored.reduceMotion).toBe(false);
      expect(service.userReducedMotion()).toBe(false);
    });

    it('sans profil en base : no-op sans erreur, état inchangé', async () => {
      const service = createService();

      await expect(service.setUserReducedMotion(true)).resolves.toBeUndefined();
      expect(await remindmeDB.users.count()).toBe(0);
      expect(service.userReducedMotion()).toBe(false);
    });

    it('erreur Dexie propagée, signal et profil inchangés', async () => {
      const service = createService();
      const userService = await addUser(false);
      vi.spyOn(remindmeDB.users, 'update').mockRejectedValue(new Error('Dexie KO'));

      await expect(service.setUserReducedMotion(true)).rejects.toThrow('Dexie KO');

      expect(userService.currentUser()?.reduceMotion).toBe(false);
      expect(service.userReducedMotion()).toBe(false);
    });
  });

  describe('reset du profil', () => {
    it('profil null : retour transitoire au cache, puis valeur par défaut du profil recréé', async () => {
      const service = createService();
      const userService = await addUser(true);
      TestBed.tick();
      expect(localStorage.getItem(STORAGE_KEY)).toBe('true');

      userService.resetState();
      // Boot cache was read once (absent at creation): transient fallback is false
      expect(service.userReducedMotion()).toBe(false);

      await remindmeDB.users.clear();
      await remindmeDB.users.add({
        name: 'Moi',
        avatar: '😊',
        theme: 'light',
        notificationsEnabled: false,
      });
      await userService.getUser();
      TestBed.tick();

      expect(service.userReducedMotion()).toBe(false);
      expect(localStorage.getItem(STORAGE_KEY)).toBe('false');
    });
  });
});
