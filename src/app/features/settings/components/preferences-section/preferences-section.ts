import { Component, computed, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MotionService } from '@core/services/motion.service';
import { NotificationService } from '@core/services/notification.service';
import { ThemeService } from '@core/services/theme.service';
import { UserService } from '@core/services/user.service';

@Component({
  selector: 'app-preferences-section',
  standalone: true,
  imports: [MatCardModule, MatSlideToggleModule],
  templateUrl: './preferences-section.html',
  styleUrl: './preferences-section.scss',
})
export class PreferencesSection {
  private readonly themeService = inject(ThemeService);
  private readonly notificationService = inject(NotificationService);
  private readonly userService = inject(UserService);
  private readonly motionService = inject(MotionService);
  private readonly snackBar = inject(MatSnackBar);

  readonly user = this.userService.currentUser;
  readonly isDark = computed(() => this.themeService.currentTheme() === 'dark');

  // Passive read of the permission (never triggers a prompt)
  readonly permission = signal(this.notificationService.permissionState());
  readonly requesting = signal(false);
  readonly notificationsOn = computed(
    () => this.user()?.notificationsEnabled === true && this.permission() === 'granted'
  );

  async onThemeToggle(event: MatSlideToggleChange): Promise<void> {
    try {
      await this.themeService.setTheme(event.checked ? 'dark' : 'light');
    } catch {
      this.snackBar.open('Erreur lors de la sauvegarde du thème.', 'OK', { duration: 4000 });
    }
  }

  readonly reducedMotion = this.motionService.reducedMotion;
  readonly systemReducedMotion = this.motionService.systemReducedMotion;

  async onReduceMotionToggle(event: MatSlideToggleChange): Promise<void> {
    try {
      await this.motionService.setUserReducedMotion(event.checked);
      // No profile loaded: the update was a no-op, align the toggle with the effective state
      if (event.source.checked !== this.reducedMotion()) {
        event.source.checked = this.reducedMotion();
      }
    } catch {
      // The database still holds the previous value: keep the toggle in sync with it
      event.source.checked = !event.checked;
      this.snackBar.open('Erreur lors de la sauvegarde de la préférence.', 'OK', {
        duration: 4000,
      });
    }
  }

  // requestPermission() is only ever called from here, on a user click
  async onNotificationsToggle(event: MatSlideToggleChange): Promise<void> {
    if (!event.checked) {
      await this.persistNotifications(event, false);
      return;
    }

    if (!this.notificationService.isSupported()) {
      this.refuse(event, 'Les notifications ne sont pas prises en charge par ce navigateur.');
      return;
    }
    if (this.notificationService.permissionState() === 'denied') {
      this.permission.set('denied');
      this.refuse(
        event,
        'Notifications bloquées : autorisez-les dans les paramètres du navigateur.'
      );
      return;
    }

    this.requesting.set(true);
    try {
      const granted = await this.notificationService.requestPermission();
      this.permission.set(this.notificationService.permissionState());
      if (!granted) {
        this.refuse(event, 'Notifications refusées.');
        return;
      }
      await this.userService.updateUser({ notificationsEnabled: true });
      this.snackBar.open('Notifications activées', 'OK', { duration: 3000 });
    } catch {
      event.source.checked = false;
      this.snackBar.open("Erreur lors de l'activation des notifications.", 'OK', {
        duration: 4000,
      });
    } finally {
      this.requesting.set(false);
    }
  }

  private async persistNotifications(event: MatSlideToggleChange, enabled: boolean): Promise<void> {
    try {
      await this.userService.updateUser({ notificationsEnabled: enabled });
    } catch {
      // The database still holds the previous value: keep the toggle in sync with it
      event.source.checked = !enabled;
      this.snackBar.open('Erreur lors de la sauvegarde de la préférence.', 'OK', {
        duration: 4000,
      });
    }
  }

  private refuse(event: MatSlideToggleChange, message: string): void {
    event.source.checked = false;
    this.snackBar.open(message, 'OK', { duration: 4000 });
  }
}
