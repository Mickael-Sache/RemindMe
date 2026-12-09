import { describe, it, expect } from 'vitest';
import { BACKUP_FORMAT, BACKUP_VERSION } from '@core/models/backup.model';
import {
  MAX_AVATAR_DATA_URL_LENGTH,
  isActivity,
  isCategory,
  isUser,
  isValidAvatar,
  parseBackup,
  validateBackup,
} from './backup-validator';

const PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';

function category(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: 1, name: 'Maison', icon: 'home', color: 'red', order: 1, ...overrides };
}

function activity(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 1,
    categoryId: 1,
    title: 'Aspirateur',
    description: 'desc',
    lastDoneAt: '2026-01-10',
    lastMarkedDoneAt: '2026-01-10',
    cycleInDays: 7,
    ...overrides,
  };
}

function user(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 1,
    name: 'Alice',
    avatar: '😊',
    theme: 'dark',
    notificationsEnabled: false,
    ...overrides,
  };
}

function legacy(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { categories: [category()], activities: [activity()], users: [user()], ...overrides };
}

function envelope(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: '2026-01-01T00:00:00.000Z',
    ...legacy(),
    ...overrides,
  };
}

function errorsOf(raw: unknown): string[] {
  const result = validateBackup(raw);
  if (result.ok) throw new Error('Validation attendue en échec');
  return result.errors;
}

describe('backup-validator', () => {
  describe('formats', () => {
    it('accepte le format legacy', () => {
      const result = validateBackup(legacy());
      expect(result.ok).toBe(true);
    });

    it('accepte le format v1 enveloppé', () => {
      const result = validateBackup(envelope());
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data.categories).toHaveLength(1);
        expect(result.data.activities).toHaveLength(1);
        expect(result.data.users).toHaveLength(1);
      }
    });

    it('refuse une version future', () => {
      expect(errorsOf(envelope({ version: BACKUP_VERSION + 1 }))).toEqual([
        'Sauvegarde créée par une version plus récente de RemindMe',
      ]);
    });

    it.each([0, -1, 1.5, '1', null])('refuse une version incorrecte (%s)', version => {
      expect(errorsOf(envelope({ version }))).toEqual(['Fichier invalide : version incorrecte']);
    });

    it('refuse un format inconnu', () => {
      expect(errorsOf(envelope({ format: 'autre' }))).toEqual([
        'Fichier invalide : format inconnu',
      ]);
    });

    it('refuse un JSON illisible', () => {
      const result = parseBackup('{pas du json');
      expect(result).toEqual({ ok: false, errors: ['Fichier JSON illisible'] });
    });

    it('parseBackup accepte un JSON valide', () => {
      expect(parseBackup(JSON.stringify(envelope())).ok).toBe(true);
    });

    it.each([null, [], 'texte', 42])('refuse une racine non objet (%s)', raw => {
      expect(errorsOf(raw)).toEqual(['Fichier invalide : structure inattendue']);
    });

    it.each(['categories', 'activities', 'users'])('refuse le tableau manquant %s', key => {
      const raw = legacy();
      delete raw[key];
      const errors = errorsOf(raw);
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(key);
    });

    it('refuse un tableau remplacé par un objet', () => {
      expect(errorsOf(legacy({ categories: {} }))).toHaveLength(1);
    });
  });

  describe('catégories', () => {
    it.each([
      ['id manquant', { id: undefined }],
      ['id décimal', { id: 1.5 }],
      ['id nul', { id: 0 }],
      ['nom vide', { name: '  ' }],
      ['nom trop long', { name: 'a'.repeat(31) }],
      ['nom non string', { name: 5 }],
      ['icon vide', { icon: '' }],
      ['color manquante', { color: undefined }],
      ['order non numérique', { order: 'x' }],
      ['order infini', { order: Infinity }],
    ])('refuse une catégorie invalide : %s', (_label, overrides) => {
      expect(isCategory(category(overrides))).toBe(false);
    });

    it('accepte une catégorie sans order', () => {
      expect(isCategory(category({ order: undefined }))).toBe(true);
    });

    it("indique l'index de la catégorie fautive", () => {
      const errors = errorsOf(legacy({ categories: [category(), category({ id: 2, name: '' })] }));
      expect(errors).toContain('Catégorie n°2 invalide');
    });
  });

  describe('activités', () => {
    it.each([
      ['categoryId manquant', { categoryId: undefined }],
      ['title vide', { title: '' }],
      ['description non string', { description: 3 }],
      ['lastDoneAt non parsable', { lastDoneAt: 'hier' }],
      ['lastDoneAt date impossible', { lastDoneAt: '2026-13-45' }],
      ['lastDoneAt manquant', { lastDoneAt: undefined }],
      ['lastMarkedDoneAt invalide', { lastMarkedDoneAt: 'nope' }],
      ['cycle 0', { cycleInDays: 0 }],
      ['cycle négatif', { cycleInDays: -3 }],
      ['cycle décimal', { cycleInDays: 1.5 }],
      ['cycle string', { cycleInDays: '7' }],
    ])('refuse une activité invalide : %s', (_label, overrides) => {
      expect(isActivity(activity(overrides))).toBe(false);
    });

    it('accepte les deux formats de date', () => {
      expect(isActivity(activity({ lastDoneAt: '2026-01-10' }))).toBe(true);
      expect(isActivity(activity({ lastDoneAt: '2026-01-10T08:30:00.000Z' }))).toBe(true);
    });

    it('accepte une activité sans champs optionnels', () => {
      expect(isActivity(activity({ description: undefined, lastMarkedDoneAt: undefined }))).toBe(
        true
      );
    });

    it("indique l'index de l'activité fautive", () => {
      const errors = errorsOf(
        legacy({ activities: [activity(), activity({ id: 2, cycleInDays: 0 })] })
      );
      expect(errors).toContain('Activité n°2 invalide');
    });
  });

  describe('profils', () => {
    it.each([
      ['name vide', { name: ' ' }],
      ['theme inconnu', { theme: 'blue' }],
      ['notificationsEnabled non booléen', { notificationsEnabled: 'oui' }],
      ['avatar manquant', { avatar: undefined }],
      ['avatar non string', { avatar: 12 }],
      ['id invalide', { id: -1 }],
    ])('refuse un profil invalide : %s', (_label, overrides) => {
      expect(isUser(user(overrides))).toBe(false);
    });

    it('accepte reduceMotion absent, true ou false', () => {
      expect(isUser(user())).toBe(true);
      expect(isUser(user({ reduceMotion: true }))).toBe(true);
      expect(isUser(user({ reduceMotion: false }))).toBe(true);
    });

    it.each([
      ['chaîne "true"', 'true'],
      ['nombre 1', 1],
      ['null', null],
      ['objet', {}],
    ])('refuse reduceMotion non booléen : %s', (_label, reduceMotion) => {
      expect(isUser(user({ reduceMotion }))).toBe(false);
      expect(errorsOf(legacy({ users: [user({ reduceMotion })] }))).toContain(
        'Profil n°1 invalide'
      );
    });

    it('parseBackup conserve reduceMotion true et false', () => {
      for (const value of [true, false]) {
        const result = parseBackup(
          JSON.stringify(envelope({ users: [user({ reduceMotion: value })] }))
        );
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.data.users[0].reduceMotion).toBe(value);
      }
    });

    it("n'ajoute pas reduceMotion quand il est absent", () => {
      const result = parseBackup(JSON.stringify(envelope()));
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.users[0]).not.toHaveProperty('reduceMotion');
    });

    it("indique l'index du profil fautif", () => {
      expect(errorsOf(legacy({ users: [user({ theme: 'x' })] }))).toContain('Profil n°1 invalide');
    });

    it('accepte 0 profil', () => {
      const result = validateBackup(legacy({ users: [] }));
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.data.users).toEqual([]);
    });

    it("refuse plus d'un profil", () => {
      const errors = errorsOf(legacy({ users: [user(), user({ id: 2 })] }));
      expect(errors).toContain('Fichier invalide : plusieurs profils trouvés');
    });
  });

  describe('avatar', () => {
    it('accepte un emoji simple', () => {
      expect(isValidAvatar('😊')).toBe(true);
    });

    it('accepte un emoji composé (1 graphème)', () => {
      expect(isValidAvatar('👨‍👩‍👧')).toBe(true);
    });

    it('refuse plusieurs emojis', () => {
      expect(isValidAvatar('😊😊')).toBe(false);
    });

    it('refuse une lettre ou une chaîne vide', () => {
      expect(isValidAvatar('a')).toBe(false);
      expect(isValidAvatar('')).toBe(false);
    });

    it('accepte une data URL image valide', () => {
      expect(isValidAvatar(PNG_DATA_URL)).toBe(true);
      expect(isValidAvatar('data:image/webp;base64,AAAA')).toBe(true);
      expect(isValidAvatar('data:image/jpeg;base64,AAAA')).toBe(true);
    });

    it('refuse une data URL SVG', () => {
      expect(isValidAvatar('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBe(false);
    });

    it('refuse une data URL non image ou non base64', () => {
      expect(isValidAvatar('data:text/html;base64,AAAA')).toBe(false);
      expect(isValidAvatar('data:image/png,AAAA')).toBe(false);
    });

    it('refuse une data URL trop longue', () => {
      const prefix = 'data:image/png;base64,';
      const tooLong = prefix + 'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH);
      expect(tooLong.length).toBeGreaterThan(MAX_AVATAR_DATA_URL_LENGTH);
      expect(isValidAvatar(tooLong)).toBe(false);
    });

    it('accepte une data URL à la limite', () => {
      const prefix = 'data:image/png;base64,';
      const atLimit = prefix + 'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH - prefix.length);
      expect(atLimit.length).toBe(MAX_AVATAR_DATA_URL_LENGTH);
      expect(isValidAvatar(atLimit)).toBe(true);
    });

    it('rejette un profil avec avatar SVG dans un fichier complet', () => {
      const raw = legacy({
        users: [user({ avatar: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' })],
      });
      expect(errorsOf(raw)).toContain('Profil n°1 invalide');
    });
  });

  describe('cohérence globale', () => {
    it('refuse les ids de catégories dupliqués', () => {
      const errors = errorsOf(legacy({ categories: [category(), category({ name: 'Autre' })] }));
      expect(errors).toContain('Fichier invalide : identifiants de catégories dupliqués');
    });

    it("refuse les ids d'activités dupliqués", () => {
      const errors = errorsOf(legacy({ activities: [activity(), activity({ title: 'B' })] }));
      expect(errors).toContain("Fichier invalide : identifiants d'activités dupliqués");
    });

    it('refuse un categoryId orphelin', () => {
      const errors = errorsOf(legacy({ activities: [activity({ categoryId: 99 })] }));
      expect(errors).toContain('Activité n°1 : catégorie inexistante dans le fichier');
    });

    it('accepte des listes vides', () => {
      const result = validateBackup({ categories: [], activities: [], users: [] });
      expect(result.ok).toBe(true);
    });
  });

  describe('nettoyage', () => {
    it('retire les champs inconnus', () => {
      const result = validateBackup(
        legacy({
          categories: [category({ extra: 'x' })],
          activities: [activity({ foo: 1 })],
          users: [user({ secret: true })],
          unknownRoot: 1,
        })
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.data.categories[0]).not.toHaveProperty('extra');
      expect(result.data.activities[0]).not.toHaveProperty('foo');
      expect(result.data.users[0]).not.toHaveProperty('secret');
      expect(result.data).not.toHaveProperty('unknownRoot');
    });

    it('conserve les champs connus', () => {
      const result = validateBackup(legacy());
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.data.categories[0]).toEqual(category());
      expect(result.data.activities[0]).toEqual(activity());
      expect(result.data.users[0]).toEqual(user());
    });

    it('ne crée pas de clés optionnelles absentes', () => {
      const result = validateBackup(
        legacy({
          categories: [category({ order: undefined })],
          activities: [activity({ description: undefined, lastMarkedDoneAt: undefined })],
        })
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(Object.keys(result.data.categories[0])).not.toContain('order');
      expect(Object.keys(result.data.activities[0])).not.toContain('description');
      expect(Object.keys(result.data.activities[0])).not.toContain('lastMarkedDoneAt');
    });
  });
});
