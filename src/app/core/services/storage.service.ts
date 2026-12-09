import { Injectable, inject } from '@angular/core';
import { remindmeDB } from '@core/db/app-db';
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  BackupEnvelope,
  ImportResult,
} from '@core/models/backup.model';
import { Category } from '@core/models/category.model';
import { User } from '@core/models/user.model';
import { ActivityService } from './activity.service';
import { parseBackup } from './backup-validator';
import { CategoryService } from './category.service';
import { ThemeService } from './theme.service';
import { UserService } from './user.service';

const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Maison', icon: 'home', color: 'oklch(0.70 0.14 145)', order: 1 },
  { name: 'Santé', icon: 'favorite', color: 'oklch(0.62 0.20 25)', order: 2 },
  { name: 'Voiture', icon: 'directions_car', color: 'oklch(0.74 0.14 65)', order: 3 },
  { name: 'Finances', icon: 'savings', color: 'oklch(0.70 0.14 220)', order: 4 },
  { name: 'Jardin', icon: 'yard', color: 'oklch(0.70 0.14 160)', order: 5 },
  { name: 'Piscine', icon: 'pool', color: 'oklch(0.70 0.14 220)', order: 6 },
  { name: 'Admin', icon: 'description', color: 'oklch(0.65 0.10 280)', order: 7 },
];

export const DEFAULT_USER: Omit<User, 'id'> = {
  name: 'Utilisateur',
  avatar: '😊',
  theme: 'dark',
  notificationsEnabled: false,
};

export class BackupValidationError extends Error {
  constructor(readonly errors: string[]) {
    super(errors[0] ?? 'Fichier invalide');
    this.name = 'BackupValidationError';
  }
}

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private readonly categoryService = inject(CategoryService);
  private readonly activityService = inject(ActivityService);
  private readonly userService = inject(UserService);
  private readonly themeService = inject(ThemeService);

  async initializeDefaults(): Promise<void> {
    // Reinforced persistance (avoid clear db from browser)
    if (navigator.storage?.persist) {
      await navigator.storage.persist();
    }

    const count = await remindmeDB.categories.count();

    // Create categories only if db is empty
    if (count === 0) {
      await remindmeDB.categories.bulkAdd(DEFAULT_CATEGORIES);
    }

    const userCount = await remindmeDB.users.count();

    // Default user profile creation if empty
    if (userCount === 0) {
      await remindmeDB.users.add({ ...DEFAULT_USER });
    }
  }

  async exportToJson(): Promise<string> {
    const [categories, activities, users] = await Promise.all([
      remindmeDB.categories.toArray(),
      remindmeDB.activities.toArray(),
      remindmeDB.users.toArray(),
    ]);

    const envelope: BackupEnvelope = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      categories,
      activities,
      users,
    };
    return JSON.stringify(envelope, null, 2);
  }

  async importFromJson(json: string): Promise<ImportResult> {
    // Full validation BEFORE any write
    const result = parseBackup(json);
    if (!result.ok) {
      throw new BackupValidationError(result.errors);
    }
    const { categories, activities, users } = result.data;
    const defaultProfileCreated = users.length === 0;

    await remindmeDB.transaction(
      'rw',
      remindmeDB.categories,
      remindmeDB.activities,
      remindmeDB.users,
      async () => {
        await remindmeDB.categories.clear();
        await remindmeDB.activities.clear();
        await remindmeDB.users.clear();

        await remindmeDB.categories.bulkAdd(categories);
        await remindmeDB.activities.bulkAdd(activities);
        if (defaultProfileCreated) {
          await remindmeDB.users.add({ ...DEFAULT_USER });
        } else {
          await remindmeDB.users.bulkAdd(users);
        }
      }
    );

    await this.reloadAll();
    return { defaultProfileCreated };
  }

  async clearAll(): Promise<void> {
    await remindmeDB.transaction(
      'rw',
      remindmeDB.categories,
      remindmeDB.activities,
      remindmeDB.users,
      async () => {
        await remindmeDB.categories.clear();
        await remindmeDB.activities.clear();
        await remindmeDB.users.clear();
      }
    );
    this.userService.resetState();
  }

  async resetToDefaults(): Promise<void> {
    await this.clearAll();
    this.themeService.clearStoredTheme();
    await this.initializeDefaults();
    await this.reloadAll();
  }

  // Reload signals from db, then apply the profile theme
  private async reloadAll(): Promise<void> {
    await Promise.all([
      this.categoryService.loadAll(),
      this.activityService.loadAll(),
      this.userService.getUser(),
    ]);
    const user = this.userService.currentUser();
    if (user) {
      this.themeService.applyTheme(user.theme);
    }
  }
}
