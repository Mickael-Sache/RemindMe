import { Component, OnInit, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivityService } from '@core/services/activity.service';
import { CategoryService } from '@core/services/category.service';
import { ProfileSection } from './components/profile-section/profile-section';
import { PreferencesSection } from './components/preferences-section/preferences-section';
import { CategoriesSection } from './components/categories-section/categories-section';
import { DataSection } from './components/data-section/data-section';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ProfileSection, PreferencesSection, CategoriesSection, DataSection],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly activityService = inject(ActivityService);
  private readonly snackBar = inject(MatSnackBar);

  async ngOnInit(): Promise<void> {
    try {
      await Promise.all([this.categoryService.loadAll(), this.activityService.loadAll()]);
    } catch {
      this.snackBar.open('Erreur lors du chargement des données.', 'OK', { duration: 4000 });
    }
  }
}
