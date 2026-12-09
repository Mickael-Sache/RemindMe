import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { ActivityService } from './activity.service';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  let service: CategoryService;
  let activityService: ActivityService;
  let catA: number;
  let catB: number;

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CategoryService);
    activityService = TestBed.inject(ActivityService);

    catA = await remindmeDB.categories.add({ name: 'A', icon: 'home', color: 'red', order: 1 });
    catB = await remindmeDB.categories.add({ name: 'B', icon: 'pool', color: 'blue', order: 2 });
    await remindmeDB.activities.bulkAdd([
      { categoryId: catA, title: 'a1', lastDoneAt: '2026-01-01', cycleInDays: 3 },
      { categoryId: catA, title: 'a2', lastDoneAt: '2026-01-01', cycleInDays: 3 },
      { categoryId: catB, title: 'b1', lastDoneAt: '2026-01-01', cycleInDays: 3 },
    ]);
    await service.loadAll();
    await activityService.loadAll();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('countActivities', () => {
    it('compte les activités de la catégorie', async () => {
      expect(await service.countActivities(catA)).toBe(2);
      expect(await service.countActivities(catB)).toBe(1);
    });

    it('retourne 0 pour une catégorie vide ou inconnue', async () => {
      const empty = await remindmeDB.categories.add({ name: 'C', icon: 'x', color: 'g', order: 3 });
      expect(await service.countActivities(empty)).toBe(0);
      expect(await service.countActivities(9999)).toBe(0);
    });
  });

  describe('deleteWithActivities', () => {
    it('supprime la catégorie et uniquement ses activités, retourne le nombre', async () => {
      const n = await service.deleteWithActivities(catA);

      expect(n).toBe(2);
      expect(await remindmeDB.categories.get(catA)).toBeUndefined();
      expect(await remindmeDB.categories.get(catB)).toBeDefined();
      const remaining = await remindmeDB.activities.toArray();
      expect(remaining.map(a => a.title)).toEqual(['b1']);
    });

    it('met à jour les signaux categories et activities', async () => {
      await service.deleteWithActivities(catA);
      expect(service.categories().map(c => c.id)).toEqual([catB]);
      expect(activityService.activities().map(a => a.title)).toEqual(['b1']);
    });

    it('retourne 0 pour une catégorie vide et la supprime', async () => {
      const empty = await remindmeDB.categories.add({ name: 'C', icon: 'x', color: 'g', order: 3 });
      await service.loadAll();

      expect(await service.deleteWithActivities(empty)).toBe(0);
      expect(await remindmeDB.categories.get(empty)).toBeUndefined();
      expect(await remindmeDB.activities.count()).toBe(3);
      expect(service.categories().map(c => c.id)).toEqual([catA, catB]);
    });

    it('est atomique : un échec dans la transaction ne supprime rien', async () => {
      vi.spyOn(remindmeDB.categories, 'delete').mockRejectedValue(new Error('boom'));

      await expect(service.deleteWithActivities(catA)).rejects.toThrow();

      expect(await remindmeDB.categories.count()).toBe(2);
      expect(await remindmeDB.activities.count()).toBe(3);
      expect(service.categories()).toHaveLength(2);
      expect(activityService.activities()).toHaveLength(3);
    });
  });

  describe('delete', () => {
    it('supprime la catégorie et met à jour le signal', async () => {
      await service.delete(catB);
      expect(await remindmeDB.categories.get(catB)).toBeUndefined();
      expect(service.categories().map(c => c.id)).toEqual([catA]);
    });
  });
});
