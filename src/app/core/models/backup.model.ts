import { Activity } from './activity.model';
import { Category } from './category.model';
import { User } from './user.model';

export const BACKUP_FORMAT = 'remindme-backup';
export const BACKUP_VERSION = 1;

export interface BackupData {
  categories: Category[];
  activities: Activity[];
  /** 0 ou 1 élément après validation */
  users: User[];
}

export interface BackupEnvelope extends BackupData {
  format: typeof BACKUP_FORMAT;
  /** Version du format d'export (indépendante de la version Dexie) */
  version: number;
  /** ISO 8601 */
  exportedAt: string;
}

export type BackupValidationResult =
  | { ok: true; data: BackupData }
  | { ok: false; errors: string[] };

export interface ImportResult {
  /** true si le fichier ne contenait aucun profil */
  defaultProfileCreated: boolean;
}
