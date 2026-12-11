import { Injectable, signal } from '@angular/core';
import { remindmeDB } from '@core/db/app-db';
import { User } from '@core/models/user.model';
import { isValidAvatar } from './backup-validator';

export const MAX_USER_NAME_LENGTH = 30;

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly _currentUser = signal<User | null>(null);
  readonly currentUser = this._currentUser.asReadonly();

  // Real id of the stored profile (not necessarily 1)
  private userId: number | null = null;

  // CRUD - Read
  async getUser(): Promise<void> {
    const user = await remindmeDB.users.toCollection().first();
    this.userId = user?.id ?? null;
    this._currentUser.set(user ?? null);
  }

  /**
   * Drops the cached profile and id.
   * Reserved to StorageService (called once the users table has been emptied):
   * must not be called from a component.
   */
  resetState(): void {
    this.userId = null;
    this._currentUser.set(null);
  }

  // CRUD - Update
  async updateUser(changes: Partial<Omit<User, 'id'>>): Promise<void> {
    if (this.userId === null) {
      await this.getUser();
    }
    if (this.userId === null) return;

    await remindmeDB.users.update(this.userId, changes);
    this._currentUser.update(u => (u ? { ...u, ...changes } : u));
  }

  async updateProfile(name: string, avatar: string): Promise<void> {
    const trimmed = name.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_USER_NAME_LENGTH) {
      throw new Error(`Le nom doit contenir entre 1 et ${MAX_USER_NAME_LENGTH} caractères.`);
    }
    if (!isValidAvatar(avatar)) {
      throw new Error('Avatar invalide.');
    }
    await this.updateUser({ name: trimmed, avatar });
  }
}
