import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_MAX_INPUT_BYTES, AVATAR_SIZE_PX, AvatarService } from './avatar.service';
import { MAX_AVATAR_DATA_URL_LENGTH } from './backup-validator';

interface FakeContext {
  drawImage: ReturnType<typeof vi.fn>;
}

describe('AvatarService', () => {
  let service: AvatarService;
  let ctx: FakeContext;
  let toDataURL: ReturnType<typeof vi.fn<(type?: string, quality?: number) => string>>;
  let bitmap: { width: number; height: number; close: ReturnType<typeof vi.fn> };

  function file(type: string, size = 10): File {
    return new File([new Uint8Array(size)], 'a', { type });
  }

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AvatarService);

    ctx = { drawImage: vi.fn() };
    toDataURL = vi.fn<(type?: string, quality?: number) => string>(
      () => 'data:image/webp;base64,AAAA'
    );
    bitmap = { width: 400, height: 200, close: vi.fn() };

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(toDataURL);
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('fromFile', () => {
    it.each(['image/svg+xml', 'image/gif', 'text/plain', ''])('refuse le type %s', async type => {
      await expect(service.fromFile(file(type))).rejects.toThrow(/Format/);
    });

    it('refuse un fichier de plus de 2 Mo', async () => {
      await expect(service.fromFile(file('image/png', AVATAR_MAX_INPUT_BYTES + 1))).rejects.toThrow(
        /trop lourde/
      );
    });

    it('accepte un fichier de exactement 2 Mo', async () => {
      await expect(service.fromFile(file('image/png', AVATAR_MAX_INPUT_BYTES))).resolves.toMatch(
        /^data:image\//
      );
    });

    it.each(['image/png', 'image/jpeg', 'image/webp'])('accepte %s', async type => {
      await expect(service.fromFile(file(type))).resolves.toBe('data:image/webp;base64,AAAA');
    });

    it('recadre au centre en 128x128 et libère le bitmap', async () => {
      await service.fromFile(file('image/png'));
      // 400x200 : side 200, sx = 100, sy = 0
      expect(ctx.drawImage).toHaveBeenCalledWith(
        bitmap,
        100,
        0,
        200,
        200,
        0,
        0,
        AVATAR_SIZE_PX,
        AVATAR_SIZE_PX
      );
      expect(bitmap.close).toHaveBeenCalledTimes(1);
    });

    it('retombe sur jpeg si le navigateur ne produit pas du webp', async () => {
      toDataURL.mockImplementation((type?: string) =>
        type === 'image/webp' ? 'data:image/png;base64,AAAA' : 'data:image/jpeg;base64,BBBB'
      );
      await expect(service.fromFile(file('image/png'))).resolves.toBe(
        'data:image/jpeg;base64,BBBB'
      );
    });

    it('échoue avec un message FR si le décodage échoue', async () => {
      vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode')));
      await expect(service.fromFile(file('image/png'))).rejects.toThrow(
        'Impossible de lire cette image.'
      );
    });

    it('échoue si le contexte canvas est indisponible, et libère le bitmap', async () => {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
      await expect(service.fromFile(file('image/png'))).rejects.toThrow(
        'Impossible de traiter cette image.'
      );
      expect(bitmap.close).toHaveBeenCalledTimes(1);
    });

    it('refuse un résultat trop volumineux', async () => {
      toDataURL.mockReturnValue('data:image/webp;base64,' + 'A'.repeat(MAX_AVATAR_DATA_URL_LENGTH));
      await expect(service.fromFile(file('image/png'))).rejects.toThrow(/trop volumineuse/);
      expect(bitmap.close).toHaveBeenCalledTimes(1);
    });
  });

  describe('isImageAvatar', () => {
    it('distingue data URL image et emoji', () => {
      expect(service.isImageAvatar('data:image/png;base64,AAAA')).toBe(true);
      expect(service.isImageAvatar('😊')).toBe(false);
      expect(service.isImageAvatar('')).toBe(false);
    });
  });
});
