import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Activity } from '@core/models/activity.model';
import { BackupData } from '@core/models/backup.model';
import fixture from '../../../../docs/fixtures/demo-backup.json';
import { parseBackup } from './backup-validator';
import { ReminderService } from './reminder.service';

const MAX_LENGTH = 30;

function parseFixture(): BackupData {
  const result = parseBackup(JSON.stringify(fixture));
  if (!result.ok) throw new Error(result.errors.join(', '));
  return result.data;
}

// `new Date('YYYY-MM-DD')` désigne minuit UTC, soit la veille à l'ouest de Greenwich :
// midi local conserve le jour écrit dans la fixture quel que soit le fuseau.
function atLocalNoon(dateOnly: string): string {
  const [year, month, day] = dateOnly.split('-').map(Number);
  return new Date(year, month - 1, day, 12).toISOString();
}

function toLocalDates(activity: Activity): Activity {
  return {
    ...activity,
    lastDoneAt: atLocalNoon(activity.lastDoneAt),
    lastMarkedDoneAt: activity.lastMarkedDoneAt && atLocalNoon(activity.lastMarkedDoneAt),
  };
}

describe('Jeu de données de démonstration (docs/fixtures/demo-backup.json)', () => {
  it('est une sauvegarde valide avec un profil aux animations réduites', () => {
    const result = parseBackup(JSON.stringify(fixture));

    expect(result).toMatchObject({ ok: true });
    const { users } = parseFixture();
    expect(users).toHaveLength(1);
    expect(users[0].reduceMotion).toBe(true);
  });

  it('rattache chaque activité à une catégorie et garde une catégorie sans activité', () => {
    const { categories, activities } = parseFixture();
    const categoryIds = categories.map(c => c.id);
    const usedIds = new Set(activities.map(a => a.categoryId));

    expect(activities.length).toBeGreaterThan(0);
    expect(activities.filter(a => !categoryIds.includes(a.categoryId))).toEqual([]);
    expect(categories.filter(c => !usedIds.has(c.id!)).length).toBeGreaterThan(0);
  });

  it('limite noms et titres à 30 caractères, avec un cas à la limite pour chacun', () => {
    const { categories, activities } = parseFixture();
    const nameLengths = categories.map(c => c.name.trim().length);
    const titleLengths = activities.map(a => a.title.trim().length);

    expect(Math.max(...nameLengths)).toBe(MAX_LENGTH);
    expect(Math.max(...titleLengths)).toBe(MAX_LENGTH);
  });

  describe('à la date de référence du 14 décembre 2026', () => {
    let service: ReminderService;
    let activities: Activity[];

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 11, 14, 10, 0));
      TestBed.configureTestingModule({});
      service = TestBed.inject(ReminderService);
      activities = parseFixture().activities.map(toLocalDates);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it.each([
      ['en retard', (days: number) => days < 0],
      ["due aujourd'hui", (days: number) => days === 0],
      ['due dans 1 à 7 jours', (days: number) => days >= 1 && days <= 7],
      ['due dans plus de 7 jours', (days: number) => days > 7],
    ])('contient une activité %s', (_state, matches) => {
      const days = activities.map(a => service.daysUntilDue(a));

      expect(days.some(matches)).toBe(true);
    });

    it("contient une activité réalisée aujourd'hui", () => {
      expect(activities.some(a => service.isDoneToday(a))).toBe(true);
    });
  });
});
