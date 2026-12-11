import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { User } from '@core/models/user.model';
import { StorageService } from './storage.service';
import { UserService } from './user.service';

const BASE_USER: Omit<User, 'id'> = {
  name: 'Alice',
  avatar: '😊',
  theme: 'dark',
  notificationsEnabled: false,
};

describe('UserService', () => {
  let service: UserService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UserService);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
    expect(service.currentUser()).toBeNull();
  });

  it('expose currentUser en lecture seule', () => {
    expect('set' in service.currentUser).toBe(false);
    expect('update' in service.currentUser).toBe(false);
  });

  describe('getUser', () => {
    it('charge le profil existant', async () => {
      const id = await remindmeDB.users.add({ ...BASE_USER });
      await service.getUser();
      expect(service.currentUser()).toEqual({ ...BASE_USER, id });
    });

    it('trouve le profil même si son id est différent de 1', async () => {
      await remindmeDB.users.add({ ...BASE_USER, id: 42 });
      await service.getUser();
      expect(service.currentUser()?.id).toBe(42);
    });

    it('laisse null si aucun profil', async () => {
      await service.getUser();
      expect(service.currentUser()).toBeNull();
    });

    it('repasse à null si le profil a disparu', async () => {
      await remindmeDB.users.add({ ...BASE_USER });
      await service.getUser();
      await remindmeDB.users.clear();
      await service.getUser();
      expect(service.currentUser()).toBeNull();
    });
  });

  describe('après StorageService.clearAll() seul', () => {
    it('invalide id et signal puis cible le nouveau profil', async () => {
      await remindmeDB.users.add({ ...BASE_USER, id: 3 });
      await service.getUser();

      await TestBed.inject(StorageService).clearAll();
      expect(service.currentUser()).toBeNull();

      await remindmeDB.users.add({ ...BASE_USER, id: 9, name: 'Nouveau' });
      await service.updateProfile('Bob', '🙂');

      expect(service.currentUser()).toMatchObject({ id: 9, name: 'Bob' });
      expect((await remindmeDB.users.get(9))?.name).toBe('Bob');
    });
  });

  describe('updateUser', () => {
    it('met à jour la base puis le signal', async () => {
      const id = await remindmeDB.users.add({ ...BASE_USER });
      await service.getUser();

      await service.updateUser({ theme: 'light', notificationsEnabled: true });

      expect(service.currentUser()).toEqual({
        ...BASE_USER,
        id,
        theme: 'light',
        notificationsEnabled: true,
      });
      expect(await remindmeDB.users.get(id)).toMatchObject({ theme: 'light' });
    });

    it('charge le profil si non chargé puis le met à jour (id ≠ 1)', async () => {
      await remindmeDB.users.add({ ...BASE_USER, id: 7 });
      await service.updateUser({ name: 'Zoé' });
      expect((await remindmeDB.users.get(7))?.name).toBe('Zoé');
      expect(service.currentUser()?.name).toBe('Zoé');
    });

    it('est sans effet sans profil', async () => {
      await service.updateUser({ name: 'Zoé' });
      expect(await remindmeDB.users.count()).toBe(0);
      expect(service.currentUser()).toBeNull();
    });

    it('ne modifie pas le signal si la base échoue', async () => {
      await remindmeDB.users.add({ ...BASE_USER });
      await service.getUser();
      vi.spyOn(remindmeDB.users, 'update').mockRejectedValue(new Error('boom'));

      await expect(service.updateUser({ name: 'X' })).rejects.toThrow('boom');
      expect(service.currentUser()?.name).toBe('Alice');
    });
  });

  describe('updateProfile', () => {
    beforeEach(async () => {
      await remindmeDB.users.add({ ...BASE_USER });
      await service.getUser();
    });

    it('trim le nom et enregistre', async () => {
      await service.updateProfile('  Bob  ', '🙂');
      expect(service.currentUser()).toMatchObject({ name: 'Bob', avatar: '🙂' });
      expect((await remindmeDB.users.toArray())[0]).toMatchObject({ name: 'Bob', avatar: '🙂' });
    });

    it('accepte un nom de 30 caractères', async () => {
      const name = 'a'.repeat(30);
      await service.updateProfile(name, '😊');
      expect(service.currentUser()?.name).toBe(name);
    });

    it.each([
      ['vide', ''],
      ['espaces', '    '],
      ['trop long', 'a'.repeat(31)],
    ])('refuse un nom %s sans écrire', async (_label, name) => {
      const updateSpy = vi.spyOn(remindmeDB.users, 'update');
      await expect(service.updateProfile(name, '😊')).rejects.toThrow(/nom/i);
      expect(updateSpy).not.toHaveBeenCalled();
      expect(service.currentUser()?.name).toBe('Alice');
    });

    it('refuse un avatar invalide sans écrire', async () => {
      const updateSpy = vi.spyOn(remindmeDB.users, 'update');
      await expect(service.updateProfile('Bob', 'data:image/svg+xml;base64,AAAA')).rejects.toThrow(
        'Avatar invalide.'
      );
      await expect(service.updateProfile('Bob', 'abc')).rejects.toThrow('Avatar invalide.');
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('écrit en base avant de mettre à jour le signal', async () => {
      let signalDuringWrite: string | undefined;
      const original = remindmeDB.users.update.bind(remindmeDB.users);
      vi.spyOn(remindmeDB.users, 'update').mockImplementation(((
        ...args: Parameters<typeof original>
      ) => {
        signalDuringWrite = service.currentUser()?.name;
        return original(...args);
      }) as typeof original);

      await service.updateProfile('Bob', '😊');
      expect(signalDuringWrite).toBe('Alice');
      expect(service.currentUser()?.name).toBe('Bob');
    });
  });
});
