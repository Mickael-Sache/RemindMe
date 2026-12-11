import { Activity } from '@core/models/activity.model';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  BackupData,
  BackupValidationResult,
} from '@core/models/backup.model';
import { Category } from '@core/models/category.model';
import { User } from '@core/models/user.model';

export const MAX_IMPORT_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_AVATAR_DATA_URL_LENGTH = 200_000;

const MAX_CATEGORY_NAME_LENGTH = 30;
const AVATAR_DATA_URL_REGEX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;
const EMOJI_REGEX = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!DATE_ONLY_REGEX.test(value) && !ISO_DATE_REGEX.test(value)) return false;
  return !Number.isNaN(Date.parse(value));
}

export function isValidAvatar(value: string): boolean {
  if (value.startsWith('data:')) {
    return value.length <= MAX_AVATAR_DATA_URL_LENGTH && AVATAR_DATA_URL_REGEX.test(value);
  }
  const segments = [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(value)];
  return segments.length === 1 && EMOJI_REGEX.test(value);
}

export function isCategory(value: unknown): value is Category {
  if (!isRecord(value)) return false;
  return (
    isPositiveInt(value['id']) &&
    isNonEmptyString(value['name']) &&
    value['name'].length <= MAX_CATEGORY_NAME_LENGTH &&
    isNonEmptyString(value['icon']) &&
    isNonEmptyString(value['color']) &&
    (value['order'] === undefined ||
      (typeof value['order'] === 'number' && Number.isFinite(value['order'])))
  );
}

export function isActivity(value: unknown): value is Activity {
  if (!isRecord(value)) return false;
  return (
    isPositiveInt(value['id']) &&
    isPositiveInt(value['categoryId']) &&
    isNonEmptyString(value['title']) &&
    (value['description'] === undefined || typeof value['description'] === 'string') &&
    isDateString(value['lastDoneAt']) &&
    (value['lastMarkedDoneAt'] === undefined || isDateString(value['lastMarkedDoneAt'])) &&
    isPositiveInt(value['cycleInDays'])
  );
}

export function isUser(value: unknown): value is User {
  if (!isRecord(value)) return false;
  return (
    isPositiveInt(value['id']) &&
    isNonEmptyString(value['name']) &&
    typeof value['avatar'] === 'string' &&
    isValidAvatar(value['avatar']) &&
    (value['theme'] === 'light' || value['theme'] === 'dark') &&
    typeof value['notificationsEnabled'] === 'boolean' &&
    (value['reduceMotion'] === undefined || typeof value['reduceMotion'] === 'boolean')
  );
}

// Builds new objects containing only known fields
function cleanCategory(c: Category): Category {
  const out: Category = { id: c.id, name: c.name, icon: c.icon, color: c.color };
  if (c.order !== undefined) out.order = c.order;
  return out;
}

function cleanActivity(a: Activity): Activity {
  const out: Activity = {
    id: a.id,
    categoryId: a.categoryId,
    title: a.title,
    lastDoneAt: a.lastDoneAt,
    cycleInDays: a.cycleInDays,
  };
  if (a.description !== undefined) out.description = a.description;
  if (a.lastMarkedDoneAt !== undefined) out.lastMarkedDoneAt = a.lastMarkedDoneAt;
  return out;
}

function cleanUser(u: User): User {
  const out: User = {
    id: u.id,
    name: u.name,
    avatar: u.avatar,
    theme: u.theme,
    notificationsEnabled: u.notificationsEnabled,
  };
  if (u.reduceMotion !== undefined) out.reduceMotion = u.reduceMotion;
  return out;
}

function hasUniqueIds(items: { id?: number }[]): boolean {
  return new Set(items.map(i => i.id)).size === items.length;
}

function validateList<T>(
  raw: unknown[],
  guard: (v: unknown) => v is T,
  label: string,
  errors: string[]
): T[] {
  const valid: T[] = [];
  raw.forEach((item, index) => {
    if (guard(item)) {
      valid.push(item);
    } else {
      errors.push(`${label} n°${index + 1} invalide`);
    }
  });
  return valid;
}

export function validateBackup(raw: unknown): BackupValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, errors: ['Fichier invalide : structure inattendue'] };
  }

  // Envelope (v1) or legacy (no "format")
  if (raw['format'] !== undefined) {
    if (raw['format'] !== BACKUP_FORMAT) {
      return { ok: false, errors: ['Fichier invalide : format inconnu'] };
    }
    const version = raw['version'];
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
      return { ok: false, errors: ['Fichier invalide : version incorrecte'] };
    }
    if (version > BACKUP_VERSION) {
      return {
        ok: false,
        errors: ['Sauvegarde créée par une version plus récente de RemindMe'],
      };
    }
  }

  const errors: string[] = [];
  const rawCategories = raw['categories'];
  const rawActivities = raw['activities'];
  const rawUsers = raw['users'];

  if (!Array.isArray(rawCategories)) errors.push('Fichier invalide : "categories" manquant');
  if (!Array.isArray(rawActivities)) errors.push('Fichier invalide : "activities" manquant');
  if (!Array.isArray(rawUsers)) errors.push('Fichier invalide : "users" manquant');
  if (!Array.isArray(rawCategories) || !Array.isArray(rawActivities) || !Array.isArray(rawUsers)) {
    return { ok: false, errors };
  }

  const categories = validateList(rawCategories, isCategory, 'Catégorie', errors);
  const activities = validateList(rawActivities, isActivity, 'Activité', errors);
  const users = validateList(rawUsers, isUser, 'Profil', errors);

  if (errors.length === 0) {
    if (!hasUniqueIds(categories))
      errors.push('Fichier invalide : identifiants de catégories dupliqués');
    if (!hasUniqueIds(activities))
      errors.push("Fichier invalide : identifiants d'activités dupliqués");
    if (!hasUniqueIds(users)) errors.push('Fichier invalide : identifiants de profils dupliqués');

    const categoryIds = new Set(categories.map(c => c.id));
    activities.forEach((a, index) => {
      if (!categoryIds.has(a.categoryId)) {
        errors.push(`Activité n°${index + 1} : catégorie inexistante dans le fichier`);
      }
    });

    if (users.length > 1) errors.push('Fichier invalide : plusieurs profils trouvés');
  }

  if (errors.length > 0) return { ok: false, errors };

  const data: BackupData = {
    categories: categories.map(cleanCategory),
    activities: activities.map(cleanActivity),
    users: users.map(cleanUser),
  };
  return { ok: true, data };
}

export function parseBackup(json: string): BackupValidationResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, errors: ['Fichier JSON illisible'] };
  }
  return validateBackup(raw);
}
