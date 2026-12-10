import { Injector, runInInjectionContext, signal } from '@angular/core';
import { MAT_DIALOG_DEFAULT_OPTIONS, MatDialogConfig } from '@angular/material/dialog';
import { ViewTransitionsFeatureOptions } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MotionService } from '@core/services/motion.service';
import { appConfig, DIALOG_DEFAULT_OPTIONS } from './app.config';

type Options = ViewTransitionsFeatureOptions;

/** Parcourt récursivement les providers (y compris EnvironmentProviders) à la recherche des options de view transitions. */
function findViewTransitionOptions(node: unknown): Options | undefined {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findViewTransitionOptions(item);
      if (found) return found;
    }
    return undefined;
  }
  if (node && typeof node === 'object') {
    const record = node as Record<string, unknown>;
    const value = record['useValue'];
    if (value && typeof value === 'object' && 'onViewTransitionCreated' in value) {
      return value as Options;
    }
    if ('ɵproviders' in record) return findViewTransitionOptions(record['ɵproviders']);
  }
  return undefined;
}

describe('appConfig : view transitions', () => {
  let reduced: ReturnType<typeof signal<boolean>>;
  let injector: Injector;
  let options: Options;

  function run(transition: { skipTransition: () => void }): void {
    runInInjectionContext(injector, () =>
      options.onViewTransitionCreated!({
        transition,
        from: {},
        to: {},
      } as unknown as Parameters<NonNullable<Options['onViewTransitionCreated']>>[0])
    );
  }

  beforeEach(() => {
    const found = findViewTransitionOptions(appConfig.providers);
    expect(found).toBeDefined();
    options = found!;
    reduced = signal(false);
    injector = Injector.create({
      providers: [{ provide: MotionService, useValue: { reducedMotion: reduced.asReadonly() } }],
    });
  });

  it('saute la transition initiale', () => {
    expect(options.skipInitialTransition).toBe(true);
  });

  it('animations non réduites : skipTransition non appelé', () => {
    const skipTransition = vi.fn();
    run({ skipTransition });
    expect(skipTransition).not.toHaveBeenCalled();
  });

  it('animations réduites : skipTransition appelé une fois', () => {
    reduced.set(true);
    const skipTransition = vi.fn();
    run({ skipTransition });
    expect(skipTransition).toHaveBeenCalledTimes(1);
  });
});

describe('appConfig : options par défaut des modales', () => {
  it('borne la largeur à l’écran', () => {
    expect(DIALOG_DEFAULT_OPTIONS.maxWidth).toBe('calc(100vw - 2rem)');
  });

  it.each(['hasBackdrop', 'restoreFocus', 'autoFocus', 'role'] as const)(
    'conserve le défaut Material de %s',
    key => {
      expect(DIALOG_DEFAULT_OPTIONS[key]).toEqual(new MatDialogConfig()[key]);
    }
  );

  it('est fournie via MAT_DIALOG_DEFAULT_OPTIONS', () => {
    expect(appConfig.providers).toContainEqual({
      provide: MAT_DIALOG_DEFAULT_OPTIONS,
      useValue: DIALOG_DEFAULT_OPTIONS,
    });
  });
});
