import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Category } from '@core/models/category.model';
import { ActivityService } from '@core/services/activity.service';
import { CategoryService } from '@core/services/category.service';
import { CategoryBadge } from '@shared/components/category-badge/category-badge';
import { CategoryDialog } from '@shared/components/category-dialog/category-dialog';
import { FORM_DIALOG_ANIMATION } from '@shared/animations/form-dialog-animation';
import { openConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-categories-section',
  standalone: true,
  imports: [MatCardModule, MatListModule, MatButtonModule, MatIconModule, CategoryBadge],
  templateUrl: './categories-section.html',
  styleUrl: './categories-section.scss',
})
export class CategoriesSection {
  private readonly categoryService = inject(CategoryService);
  private readonly activityService = inject(ActivityService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  readonly categories = this.categoryService.categories;

  readonly countByCategory = computed(() => {
    const map = new Map<number, number>();
    for (const activity of this.activityService.activities()) {
      map.set(activity.categoryId, (map.get(activity.categoryId) ?? 0) + 1);
    }
    return map;
  });

  countLabel(category: Category): string {
    const n = this.countByCategory().get(category.id!) ?? 0;
    return n === 0 ? 'Aucune activité' : n === 1 ? '1 activité' : `${n} activités`;
  }

  onAdd(): void {
    this.dialog.open(CategoryDialog, { data: {}, width: '480px', ...FORM_DIALOG_ANIMATION });
  }

  onEdit(category: Category): void {
    this.dialog.open(CategoryDialog, {
      data: { category },
      width: '480px',
      ...FORM_DIALOG_ANIMATION,
    });
  }

  async onDelete(category: Category): Promise<void> {
    if (category.id === undefined) return;

    let count: number;
    try {
      count = await this.categoryService.countActivities(category.id);
    } catch {
      this.snackBar.open('Erreur lors de la lecture des activités de la catégorie.', 'OK', {
        duration: 4000,
      });
      return;
    }

    const confirmed =
      count === 0
        ? await openConfirmDialog(this.dialog, {
            title: 'Supprimer la catégorie ?',
            message: `La catégorie « ${category.name} » sera supprimée.`,
            confirmLabel: 'Supprimer',
            destructive: true,
          })
        : await openConfirmDialog(this.dialog, {
            title: 'Supprimer la catégorie et ses activités ?',
            message: `La catégorie « ${category.name} » contient ${count} activité(s). Elles seront définitivement supprimées avec la catégorie.`,
            confirmLabel: 'Tout supprimer',
            destructive: true,
          });
    if (!confirmed) return;

    try {
      const deleted = await this.categoryService.deleteWithActivities(category.id);
      const message =
        deleted === 0 ? 'Catégorie supprimée' : `Catégorie et ${deleted} activité(s) supprimées`;
      this.snackBar.open(message, 'OK', { duration: 3000 });
    } catch {
      this.snackBar.open('Erreur lors de la suppression de la catégorie.', 'OK', {
        duration: 4000,
      });
    }
  }
}
