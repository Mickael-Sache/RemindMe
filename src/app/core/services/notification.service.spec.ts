import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from './notification.service';

interface FakeNotificationStatic {
  permission: NotificationPermission;
  requestPermission: ReturnType<typeof vi.fn>;
}

function installNotification(permission: NotificationPermission): FakeNotificationStatic {
  const fake = vi.fn() as unknown as FakeNotificationStatic;
  fake.permission = permission;
  fake.requestPermission = vi.fn().mockResolvedValue(permission);
  Object.defineProperty(window, 'Notification', {
    value: fake,
    configurable: true,
    writable: true,
  });
  return fake;
}

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    Reflect.deleteProperty(window, 'Notification');
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('isSupported', () => {
    it('retourne false sans Notification', () => {
      Reflect.deleteProperty(window, 'Notification');
      expect(service.isSupported()).toBe(false);
    });

    it('retourne true avec Notification', () => {
      installNotification('default');
      expect(service.isSupported()).toBe(true);
    });
  });

  describe('permissionState', () => {
    it("retourne 'unsupported' sans Notification", () => {
      Reflect.deleteProperty(window, 'Notification');
      expect(service.permissionState()).toBe('unsupported');
    });

    it.each(['default', 'granted', 'denied'] as const)('retourne %s', permission => {
      installNotification(permission);
      expect(service.permissionState()).toBe(permission);
    });

    it('ne déclenche jamais requestPermission', () => {
      const fake = installNotification('default');
      service.permissionState();
      service.isSupported();
      expect(fake.requestPermission).not.toHaveBeenCalled();
    });
  });

  describe('requestPermission', () => {
    it('retourne false sans Notification', async () => {
      Reflect.deleteProperty(window, 'Notification');
      expect(await service.requestPermission()).toBe(false);
    });

    it('retourne true si accordée', async () => {
      const fake = installNotification('default');
      fake.requestPermission.mockResolvedValue('granted');
      expect(await service.requestPermission()).toBe(true);
      expect(fake.requestPermission).toHaveBeenCalledTimes(1);
    });

    it('retourne false si refusée', async () => {
      const fake = installNotification('default');
      fake.requestPermission.mockResolvedValue('denied');
      expect(await service.requestPermission()).toBe(false);
    });
  });
});
