import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, withViewTransitions } from '@angular/router';
// import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

import { MATERIAL_ANIMATIONS, provideNativeDateAdapter } from '@angular/material/core';
import { LOCALE_ID } from '@angular/core';
import { MotionService } from '@core/services/motion.service';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';

import { routes } from './app.routes';
//import { provideServiceWorker } from '@angular/service-worker';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition }) => {
          if (inject(MotionService).reducedMotion()) transition.skipTransition();
        },
      })
    ),
    provideNativeDateAdapter(),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
    provideAppInitializer(() => {
      inject(MotionService); // reduce-motion class set before the first render
    }),
    {
      provide: MATERIAL_ANIMATIONS,
      useFactory: () => {
        const motion = inject(MotionService);
        return {
          get animationsDisabled(): boolean {
            return motion.reducedMotion();
          },
        };
      },
    },
  ],
};
