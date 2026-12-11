import { Component, inject, signal, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from '@core/services/theme.service';
import { StorageService } from '@core/services/storage.service';
import { UserService } from '@core/services/user.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <router-outlet />
  `,
})
export class App implements OnInit {
  protected readonly title = signal('remindme');
  themeService = inject(ThemeService);
  storageService = inject(StorageService);
  userService = inject(UserService);
  private readonly snackBar = inject(MatSnackBar);

  async ngOnInit(): Promise<void> {
    this.themeService.applyStoredTheme();
    try {
      await this.storageService.initializeDefaults();
      await this.userService.getUser();
    } catch {
      this.snackBar.open('Impossible de charger vos données.', 'OK', { duration: 5000 });
    }
  }
}
