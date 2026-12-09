import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_IMPORT_SIZE_BYTES } from '@core/services/backup-validator';
import { BackupValidationError, StorageService } from '@core/services/storage.service';
import { ConfirmDialog } from '@shared/components/confirm-dialog/confirm-dialog';
import { DataSection, LOADING_INDICATOR_DELAY_MS } from './data-section';

interface FakeFile {
  size: number;
  text: ReturnType<typeof vi.fn>;
}

function fileEvent(file: FakeFile | undefined): {
  event: Event;
  input: { files: FakeFile[] | undefined; value: string };
} {
  const input = { files: file ? [file] : undefined, value: 'C:\\fakepath\\b.json' };
  return { event: { target: input } as unknown as Event, input };
}

function fakeFile(content = '{}', size = content.length): FakeFile {
  return { size, text: vi.fn().mockResolvedValue(content) };
}

describe('DataSection', () => {
  let fixture: ComponentFixture<DataSection>;
  let component: DataSection;
  let exportToJson: ReturnType<typeof vi.fn>;
  let importFromJson: ReturnType<typeof vi.fn>;
  let resetToDefaults: ReturnType<typeof vi.fn>;
  let dialogOpen: ReturnType<typeof vi.fn>;
  let snackOpen: ReturnType<typeof vi.fn>;
  let confirmResult: boolean | undefined;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const buttons = (): HTMLButtonElement[] =>
    Array.from(root().querySelectorAll('button')) as HTMLButtonElement[];
  const confirmCalls = (): number =>
    dialogOpen.mock.calls.filter(c => c[0] === ConfirmDialog).length;
  const messages = (): string[] => snackOpen.mock.calls.map(c => c[0] as string);

  beforeEach(async () => {
    exportToJson = vi.fn().mockResolvedValue('{"a":1}');
    importFromJson = vi.fn().mockResolvedValue({ defaultProfileCreated: false });
    resetToDefaults = vi.fn().mockResolvedValue(undefined);
    snackOpen = vi.fn();
    confirmResult = true;
    dialogOpen = vi.fn().mockImplementation(() => ({ afterClosed: () => of(confirmResult) }));

    await TestBed.configureTestingModule({
      imports: [DataSection],
      providers: [
        { provide: StorageService, useValue: { exportToJson, importFromJson, resetToDefaults } },
        { provide: MatDialog, useValue: { open: dialogOpen } },
        { provide: MatSnackBar, useValue: { open: snackOpen } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DataSection);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('export', () => {
    let createObjectURL: ReturnType<typeof vi.fn>;
    let revokeObjectURL: ReturnType<typeof vi.fn>;
    let clickSpy: ReturnType<typeof vi.spyOn>;
    let downloads: string[];

    beforeEach(() => {
      // Fake timers for every export test: the deferred revokeObjectURL must run while the
      // URL stub is still in place (flushed in afterEach below)
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
      createObjectURL = vi.fn().mockReturnValue('blob:fake-url');
      revokeObjectURL = vi.fn();
      // jsdom does not implement these statics: stub the global (restored by unstubAllGlobals)
      class FakeURL extends URL {
        static override createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
        static override revokeObjectURL = revokeObjectURL as unknown as typeof URL.revokeObjectURL;
      }
      vi.stubGlobal('URL', FakeURL);
      downloads = [];
      clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement
      ) {
        downloads.push(`${this.download}|${this.href}`);
      });
    });

    afterEach(() => {
      // Runs before the outer afterEach (unstubAllGlobals / useRealTimers)
      vi.runOnlyPendingTimers();
    });

    it('télécharge remindme-backup-AAAA-MM-JJ.json via un Blob JSON', async () => {
      vi.setSystemTime(new Date(2026, 2, 5, 10, 0, 0));

      await component.onExport();

      expect(exportToJson).toHaveBeenCalledTimes(1);
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      const blob = createObjectURL.mock.calls[0][0] as Blob;
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('application/json');
      expect(await blob.text()).toBe('{"a":1}');
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(downloads[0]).toContain('remindme-backup-2026-03-05.json|');
      expect(downloads[0]).toContain('blob:fake-url');
      expect(messages()).toEqual(['Sauvegarde exportée']);
    });

    it("révoque l'URL de façon différée (pas juste après le clic)", async () => {
      await component.onExport();
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).not.toHaveBeenCalled();

      vi.runAllTimers();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake-url');
    });

    it("révoque l'URL même si le clic échoue", async () => {
      clickSpy.mockImplementation(() => {
        throw new Error('click');
      });

      await component.onExport();
      expect(messages()).toEqual(["Erreur lors de l'export des données."]);

      vi.runAllTimers();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake-url');
    });

    it('formate correctement un jour à deux chiffres et le 31 décembre', async () => {
      vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 0));
      await component.onExport();
      expect(downloads[0]).toContain('remindme-backup-2026-12-31.json');
    });

    it("ne laisse aucun lien dans le DOM après l'export", async () => {
      await component.onExport();
      expect(document.body.querySelector('a[download]')).toBeNull();
    });

    it("erreur d'export : snackbar, aucun téléchargement", async () => {
      exportToJson.mockRejectedValue(new Error('boom'));
      await component.onExport();
      expect(createObjectURL).not.toHaveBeenCalled();
      expect(clickSpy).not.toHaveBeenCalled();
      expect(messages()).toEqual(["Erreur lors de l'export des données."]);
    });

    it('le bouton Exporter déclenche exportToJson', async () => {
      buttons()
        .find(b => b.textContent?.includes('Exporter'))!
        .click();
      await vi.waitFor(() => expect(exportToJson).toHaveBeenCalledTimes(1));
    });
  });

  describe('import', () => {
    it('fichier trop gros : refus avant lecture, ni confirmation ni import', async () => {
      const file = fakeFile('{}', MAX_IMPORT_SIZE_BYTES + 1);
      const { event, input } = fileEvent(file);

      await component.onImportFileSelected(event);

      expect(file.text).not.toHaveBeenCalled();
      expect(importFromJson).not.toHaveBeenCalled();
      expect(confirmCalls()).toBe(0);
      expect(messages()[0]).toContain('trop volumineux');
      expect(messages()[0]).toContain('5 Mo');
      expect(input.value).toBe('');
    });

    it('fichier de taille exactement maximale : accepté', async () => {
      const file = fakeFile('{}', MAX_IMPORT_SIZE_BYTES);
      await component.onImportFileSelected(fileEvent(file).event);
      expect(importFromJson).toHaveBeenCalledWith('{}');
    });

    it('aucun fichier : rien ne se passe', async () => {
      await component.onImportFileSelected(fileEvent(undefined).event);
      expect(dialogOpen).not.toHaveBeenCalled();
      expect(importFromJson).not.toHaveBeenCalled();
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it("réinitialise l'input pour permettre de rechoisir le même fichier", async () => {
      const { event, input } = fileEvent(fakeFile());
      await component.onImportFileSelected(event);
      expect(input.value).toBe('');
    });

    it('confirm false : importFromJson non appelé, fichier non lu', async () => {
      confirmResult = false;
      const file = fakeFile();
      await component.onImportFileSelected(fileEvent(file).event);
      expect(confirmCalls()).toBe(1);
      expect(importFromJson).not.toHaveBeenCalled();
      expect(file.text).not.toHaveBeenCalled();
      expect(snackOpen).not.toHaveBeenCalled();
      expect(component.busy()).toBe(false);
    });

    it('succès : importFromJson reçoit le contenu, snackbar de succès', async () => {
      await component.onImportFileSelected(fileEvent(fakeFile('{"x":1}')).event);
      expect(importFromJson).toHaveBeenCalledWith('{"x":1}');
      expect(messages()).toEqual(['Données importées']);
      expect(component.busy()).toBe(false);
    });

    it('defaultProfileCreated : snackbar d’information supplémentaire', async () => {
      importFromJson.mockResolvedValue({ defaultProfileCreated: true });
      await component.onImportFileSelected(fileEvent(fakeFile()).event);
      expect(messages().length).toBe(2);
      expect(messages()[0]).toBe('Données importées');
      expect(messages()[1]).toContain('profil par défaut');
    });

    it('BackupValidationError avec plusieurs erreurs : message + (+N autre(s))', async () => {
      importFromJson.mockRejectedValue(
        new BackupValidationError(['categories[0].name invalide', 'e2', 'e3'])
      );
      await component.onImportFileSelected(fileEvent(fakeFile()).event);
      expect(messages()).toEqual(['Import impossible : categories[0].name invalide (+2 autre(s))']);
      expect(component.busy()).toBe(false);
    });

    it('BackupValidationError avec une seule erreur : pas de suffixe', async () => {
      importFromJson.mockRejectedValue(new BackupValidationError(['JSON invalide']));
      await component.onImportFileSelected(fileEvent(fakeFile()).event);
      expect(messages()).toEqual(['Import impossible : JSON invalide']);
    });

    it('erreur inattendue : snackbar générique, aucune donnée modifiée', async () => {
      importFromJson.mockRejectedValue(new Error('Dexie'));
      await component.onImportFileSelected(fileEvent(fakeFile()).event);
      expect(messages()).toEqual(["Erreur lors de l'import, aucune donnée n'a été modifiée."]);
      expect(component.busy()).toBe(false);
    });

    it('erreur de lecture du fichier : snackbar générique, importFromJson non appelé', async () => {
      const file = fakeFile();
      file.text.mockRejectedValue(new Error('read'));
      await component.onImportFileSelected(fileEvent(file).event);
      expect(importFromJson).not.toHaveBeenCalled();
      expect(messages()[0]).toContain("Erreur lors de l'import");
    });

    it("l'input fichier a un aria-label et accepte le JSON", () => {
      const input = root().querySelector('input[type="file"]') as HTMLInputElement;
      expect(input.getAttribute('aria-label')).toBeTruthy();
      expect(input.getAttribute('accept')).toContain('json');
    });
  });

  describe('réinitialisation', () => {
    it('confirm false : rien ne se passe', async () => {
      confirmResult = false;
      await component.onReset();
      expect(confirmCalls()).toBe(1);
      expect(resetToDefaults).not.toHaveBeenCalled();
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('confirm true : resetToDefaults appelé puis snackbar', async () => {
      await component.onReset();
      expect(resetToDefaults).toHaveBeenCalledTimes(1);
      expect(messages()).toEqual(['Application réinitialisée']);
      expect(component.busy()).toBe(false);
    });

    it('le dialogue de confirmation est destructif', async () => {
      await component.onReset();
      const call = dialogOpen.mock.calls.find(c => c[0] === ConfirmDialog)!;
      expect(call[1].data.destructive).toBe(true);
    });

    it("resetToDefaults rejette : snackbar d'erreur, busy remis à false", async () => {
      resetToDefaults.mockRejectedValue(new Error('boom'));
      await component.onReset();
      expect(messages().length).toBe(1);
      expect(messages()[0]).toContain('Échec de la réinitialisation');
      expect(component.busy()).toBe(false);
    });
  });

  describe('indicateur de chargement', () => {
    const progressBar = (): Element | null => root().querySelector('mat-progress-bar');
    const statusText = (): string => root().querySelector('.status')?.textContent?.trim() ?? '';
    const card = (): HTMLElement => root().querySelector('mat-card') as HTMLElement;
    const flush = async (): Promise<void> => {
      for (let i = 0; i < 10; i++) await Promise.resolve();
    };
    const advance = (ms: number): void => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    });

    it('import : rien avant 300 ms, puis barre + texte, puis disparition (succès)', async () => {
      let resolve!: (v: { defaultProfileCreated: boolean }) => void;
      importFromJson.mockReturnValue(new Promise(r => (resolve = r)));

      const pending = component.onImportFileSelected(fileEvent(fakeFile()).event);
      await flush();
      fixture.detectChanges();
      expect(component.busy()).toBe(true);
      expect(card().getAttribute('aria-busy')).toBe('true');

      advance(LOADING_INDICATOR_DELAY_MS - 1);
      expect(progressBar()).toBeNull();
      expect(statusText()).toBe('');

      advance(1);
      expect(progressBar()).not.toBeNull();
      expect(statusText()).toBe('Import en cours…');
      expect(root().querySelector('.status-text')?.getAttribute('aria-live')).toBe('polite');
      // Live region is separate from the progress bar: the message is not duplicated inside it
      expect(progressBar()?.closest('[aria-live]')).toBeNull();

      resolve({ defaultProfileCreated: false });
      await pending;
      fixture.detectChanges();
      expect(progressBar()).toBeNull();
      expect(statusText()).toBe('');
      expect(card().getAttribute('aria-busy')).toBe('false');
    });

    it('import en erreur : l’indicateur disparaît', async () => {
      let reject!: (e: Error) => void;
      importFromJson.mockReturnValue(new Promise((_, r) => (reject = r)));

      const pending = component.onImportFileSelected(fileEvent(fakeFile()).event);
      await flush();
      advance(LOADING_INDICATOR_DELAY_MS);
      expect(progressBar()).not.toBeNull();

      reject(new Error('boom'));
      await pending;
      fixture.detectChanges();
      expect(progressBar()).toBeNull();
      expect(card().getAttribute('aria-busy')).toBe('false');
    });

    it('réinitialisation : texte dédié après 300 ms puis disparition (succès)', async () => {
      let resolve!: () => void;
      resetToDefaults.mockReturnValue(new Promise<void>(r => (resolve = r)));

      const pending = component.onReset();
      await flush();
      advance(LOADING_INDICATOR_DELAY_MS - 1);
      expect(progressBar()).toBeNull();

      advance(1);
      expect(progressBar()).not.toBeNull();
      expect(statusText()).toBe('Réinitialisation en cours…');

      resolve();
      await pending;
      fixture.detectChanges();
      expect(progressBar()).toBeNull();
      expect(card().getAttribute('aria-busy')).toBe('false');
    });

    it('réinitialisation en erreur : l’indicateur disparaît', async () => {
      let reject!: (e: Error) => void;
      resetToDefaults.mockReturnValue(new Promise<void>((_, r) => (reject = r)));

      const pending = component.onReset();
      await flush();
      advance(LOADING_INDICATOR_DELAY_MS);
      expect(progressBar()).not.toBeNull();

      reject(new Error('boom'));
      await pending;
      fixture.detectChanges();
      expect(progressBar()).toBeNull();
    });

    it('opération plus courte que 300 ms : indicateur jamais affiché', async () => {
      await component.onReset();
      advance(LOADING_INDICATOR_DELAY_MS * 3);
      expect(progressBar()).toBeNull();
      expect(statusText()).toBe('');
      expect(vi.getTimerCount()).toBe(0);
    });

    it('la destruction du composant nettoie le timer en attente', async () => {
      resetToDefaults.mockReturnValue(new Promise<void>(() => undefined));
      const before = vi.getTimerCount();
      void component.onReset();
      await flush();
      expect(vi.getTimerCount()).toBeGreaterThan(before);

      fixture.destroy();
      vi.advanceTimersByTime(LOADING_INDICATOR_DELAY_MS);
      expect(component.progressVisible()).toBe(false);
    });
  });

  describe('état occupé', () => {
    it('désactive les trois boutons pendant une réinitialisation puis les réactive', async () => {
      let resolve!: () => void;
      resetToDefaults.mockReturnValue(new Promise<void>(r => (resolve = r)));

      const pending = component.onReset();
      await vi.waitFor(() => expect(component.busy()).toBe(true));
      fixture.detectChanges();
      expect(buttons().length).toBe(3);
      buttons().forEach(b => expect(b.disabled).toBe(true));

      resolve();
      await pending;
      fixture.detectChanges();
      buttons().forEach(b => expect(b.disabled).toBe(false));
    });

    it('désactive les boutons pendant un import', async () => {
      let resolve!: (v: { defaultProfileCreated: boolean }) => void;
      importFromJson.mockReturnValue(new Promise(r => (resolve = r)));

      const pending = component.onImportFileSelected(fileEvent(fakeFile()).event);
      await vi.waitFor(() => expect(component.busy()).toBe(true));
      fixture.detectChanges();
      buttons().forEach(b => expect(b.disabled).toBe(true));

      resolve({ defaultProfileCreated: false });
      await pending;
      fixture.detectChanges();
      buttons().forEach(b => expect(b.disabled).toBe(false));
    });
  });
});
