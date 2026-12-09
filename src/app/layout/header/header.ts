import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ThemeService } from '@core/services/theme.service';
import { ActivityService } from '@core/services/activity.service';
import { AvatarService } from '@core/services/avatar.service';
import { UserService } from '@core/services/user.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, MatIconModule, MatButtonModule, MatBadgeModule, MatTooltipModule],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  // Inject ThemeService into header
  themeService = inject(ThemeService);
  activityService = inject(ActivityService);
  private readonly userService = inject(UserService);
  private readonly avatarService = inject(AvatarService);
  private readonly snackBar = inject(MatSnackBar);

  readonly user = this.userService.currentUser;

  readonly avatarKind = computed<'image' | 'emoji' | 'none'>(() => {
    const avatar = this.user()?.avatar;
    if (!avatar) return 'none';
    return this.avatarService.isImageAvatar(avatar) ? 'image' : 'emoji';
  });

  /** Liste à un élément trackée par la valeur de l'avatar : tout changement recrée le nœud et rejoue l'animation d'entrée. */
  readonly avatarKeys = computed(() => [this.user()?.avatar ?? '']);

  /**
   * Liste à un élément trackée par le nom de l'icône de thème : chaque bascule recrée le
   * <mat-icon> et rejoue l'animation d'entrée (rotation + zoom + fondu).
   */
  readonly themeIconKeys = computed(() => [
    this.themeService.currentTheme() === 'light' ? 'dark_mode' : 'light_mode',
  ]);

  readonly profileLabel = computed(() => {
    const user = this.user();
    return user ? `Profil et paramètres de ${user.name}` : 'Profil et paramètres';
  });

  async onToggleTheme(): Promise<void> {
    try {
      await this.themeService.toggleTheme();
    } catch {
      this.snackBar.open('Erreur lors de la sauvegarde du thème.', 'OK', { duration: 4000 });
    }
  }
}
