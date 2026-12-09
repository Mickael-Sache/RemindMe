import { Injectable } from '@angular/core';
import { MAX_AVATAR_DATA_URL_LENGTH } from './backup-validator';

export const AVATAR_ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const AVATAR_MAX_INPUT_BYTES = 2 * 1024 * 1024;
export const AVATAR_SIZE_PX = 128;

@Injectable({
  providedIn: 'root',
})
export class AvatarService {
  /** Resizes (center crop, 128x128) an image file into a data URL */
  async fromFile(file: File): Promise<string> {
    if (!(AVATAR_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      throw new Error("Format d'image non accepté (PNG, JPEG ou WebP uniquement).");
    }
    if (file.size > AVATAR_MAX_INPUT_BYTES) {
      throw new Error('Image trop lourde (2 Mo maximum).');
    }

    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      throw new Error('Impossible de lire cette image.');
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.width = AVATAR_SIZE_PX;
      canvas.height = AVATAR_SIZE_PX;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Impossible de traiter cette image.');

      const side = Math.min(bitmap.width, bitmap.height);
      const sx = (bitmap.width - side) / 2;
      const sy = (bitmap.height - side) / 2;
      ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX);

      let dataUrl = canvas.toDataURL('image/webp', 0.85);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      }
      if (dataUrl.length > MAX_AVATAR_DATA_URL_LENGTH) {
        throw new Error('Image trop volumineuse après traitement.');
      }
      return dataUrl;
    } finally {
      bitmap.close();
    }
  }

  isImageAvatar(avatar: string): boolean {
    return avatar.startsWith('data:image/');
  }
}
