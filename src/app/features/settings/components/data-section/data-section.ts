import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MAX_IMPORT_SIZE_BYTES } from '@core/services/backup-validator';
import { BackupValidationError, StorageService } from '@core/services/storage.service';
import { openConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';

/** Délai avant d'afficher l'indicateur de chargement (évite un flash sur opération rapide). */
export const LOADING_INDICATOR_DELAY_MS = 300;

@Component({
  selector: 'app-data-section',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './data-section.html',
  styleUrl: './data-section.scss',
})
export class DataSection {
  private readonly storageService = inject(StorageService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly busyState = signal(false);
  readonly busy = this.busyState.asReadonly();

  private readonly operation = signal<'import' | 'reset' | null>(null);
  private readonly indicatorVisible = signal(false);
  private indicatorTimer: ReturnType<typeof setTimeout> | undefined;

  /** Le texte et la barre de progression ne s'affichent qu'après le délai (évite un flash). */
  readonly progressVisible = this.indicatorVisible.asReadonly();
  readonly progressMessage = computed(() =>
    this.operation() === 'reset' ? 'Réinitialisation en cours…' : 'Import en cours…'
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.indicatorTimer));
  }

  async onExport(): Promise<void> {
    let url: string | undefined;
    try {
      const json = await this.storageService.exportToJson();
      const blob = new Blob([json], { type: 'application/json' });
      url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `remindme-backup-${this.formatDate(new Date())}.json`;
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
      }
      this.snackBar.open('Sauvegarde exportée', 'OK', { duration: 3000 });
    } catch {
      this.snackBar.open("Erreur lors de l'export des données.", 'OK', { duration: 4000 });
    } finally {
      if (url !== undefined) {
        const objectUrl = url;
        // Deferred: revoking right after click() can cancel the download (Safari)
        setTimeout(() => URL.revokeObjectURL(objectUrl));
      }
    }
  }

  async onImportFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Allow selecting the same file again later
    input.value = '';
    if (!file) return;

    if (file.size > MAX_IMPORT_SIZE_BYTES) {
      this.snackBar.open(
        `Fichier trop volumineux (maximum ${MAX_IMPORT_SIZE_BYTES / (1024 * 1024)} Mo).`,
        'OK',
        { duration: 4000 }
      );
      return;
    }

    const confirmed = await openConfirmDialog(this.dialog, {
      title: 'Remplacer toutes les données ?',
      message:
        'Les catégories, activités et le profil actuels seront définitivement écrasés par le contenu du fichier. Pensez à exporter vos données avant d’importer.',
      confirmLabel: 'Importer',
      destructive: true,
    });
    if (!confirmed) return;

    this.startBusy('import');
    try {
      const json = await file.text();
      const result = await this.storageService.importFromJson(json);
      this.snackBar.open('Données importées', 'OK', { duration: 3000 });
      if (result.defaultProfileCreated) {
        this.snackBar.open(
          'Aucun profil dans le fichier : un profil par défaut a été créé.',
          'OK',
          { duration: 5000 }
        );
      }
    } catch (error) {
      if (error instanceof BackupValidationError) {
        const others = error.errors.length - 1;
        const suffix = others > 0 ? ` (+${others} autre(s))` : '';
        this.snackBar.open(`Import impossible : ${error.errors[0]}${suffix}`, 'OK', {
          duration: 6000,
        });
      } else {
        this.snackBar.open("Erreur lors de l'import, aucune donnée n'a été modifiée.", 'OK', {
          duration: 5000,
        });
      }
    } finally {
      this.endBusy();
    }
  }

  async onReset(): Promise<void> {
    const confirmed = await openConfirmDialog(this.dialog, {
      title: 'Tout réinitialiser ?',
      message:
        'Les activités, catégories, profil et thème seront réinitialisés. Les catégories et le profil par défaut seront recréés. Cette action est irréversible.',
      confirmLabel: 'Réinitialiser',
      destructive: true,
    });
    if (!confirmed) return;

    this.startBusy('reset');
    try {
      await this.storageService.resetToDefaults();
      this.snackBar.open('Application réinitialisée', 'OK', { duration: 3000 });
    } catch {
      // resetToDefaults is not atomic: the database may be left empty
      this.snackBar.open(
        'Échec de la réinitialisation : les données ont pu être partiellement effacées. Rechargez l’application.',
        'OK',
        { duration: 8000 }
      );
    } finally {
      this.endBusy();
    }
  }

  private startBusy(operation: 'import' | 'reset'): void {
    clearTimeout(this.indicatorTimer);
    this.operation.set(operation);
    this.busyState.set(true);
    this.indicatorTimer = setTimeout(
      () => this.indicatorVisible.set(true),
      LOADING_INDICATOR_DELAY_MS
    );
  }

  private endBusy(): void {
    clearTimeout(this.indicatorTimer);
    this.indicatorTimer = undefined;
    this.indicatorVisible.set(false);
    this.busyState.set(false);
  }

  private formatDate(date: Date): string {
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
}
