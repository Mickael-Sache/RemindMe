import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmDialogData, openConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let dialog: MatDialog;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MatDialogModule] });
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    dialog.closeAll();
  });

  async function open(data: Partial<ConfirmDialogData> = {}): Promise<{
    result: Promise<boolean>;
    buttons: HTMLButtonElement[];
  }> {
    const result = openConfirmDialog(dialog, { title: 'Titre', message: 'Message', ...data });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(document.querySelector('app-confirm-dialog button')).not.toBeNull();
    });
    TestBed.tick();
    const buttons = Array.from(
      document.querySelectorAll<HTMLButtonElement>('app-confirm-dialog button')
    );
    return { result, buttons };
  }

  it('affiche titre, message et libellés par défaut', async () => {
    const { buttons } = await open();
    expect(document.querySelector('h2')?.textContent?.trim()).toBe('Titre');
    expect(document.querySelector('mat-dialog-content')?.textContent?.trim()).toBe('Message');
    expect(buttons.map(b => b.textContent?.trim())).toEqual(['Annuler', 'Confirmer']);
  });

  it('affiche les libellés personnalisés', async () => {
    const { buttons } = await open({ confirmLabel: 'Supprimer', cancelLabel: 'Garder' });
    expect(buttons.map(b => b.textContent?.trim())).toEqual(['Garder', 'Supprimer']);
  });

  it('applique la classe destructive uniquement si demandé', async () => {
    const first = await open({ destructive: true });
    expect(first.buttons[1].classList.contains('confirm--destructive')).toBe(true);
    expect(first.buttons[0].classList.contains('confirm--destructive')).toBe(false);
    dialog.closeAll();
    await first.result;

    await vi.waitFor(() => {
      expect(document.querySelector('app-confirm-dialog')).toBeNull();
    });
    const second = await open();
    expect(second.buttons[1].classList.contains('confirm--destructive')).toBe(false);
  });

  it('utilise role alertdialog et le message comme description', async () => {
    await open();
    const container = document.querySelector('mat-dialog-container');
    expect(container?.getAttribute('role')).toBe('alertdialog');
    expect(container?.getAttribute('aria-describedby')).toBe('confirm-dialog-message');
    expect(document.getElementById('confirm-dialog-message')).not.toBeNull();
  });

  it('confirmer résout true', async () => {
    const { result, buttons } = await open();
    buttons[1].click();
    expect(await result).toBe(true);
  });

  it('annuler résout false', async () => {
    const { result, buttons } = await open();
    buttons[0].click();
    expect(await result).toBe(false);
  });

  it('Échap résout false', async () => {
    const { result } = await open();
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true })
    );
    expect(await result).toBe(false);
  });

  it('clic sur le backdrop résout false', async () => {
    const { result } = await open();
    const backdrop = document.querySelector<HTMLElement>('.cdk-overlay-backdrop');
    expect(backdrop).not.toBeNull();
    backdrop?.click();
    expect(await result).toBe(false);
  });

  it('résout false si le dialog est fermé sans valeur', async () => {
    const { result } = await open();
    dialog.closeAll();
    expect(await result).toBe(false);
  });
});
