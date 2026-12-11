import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Activity } from '@core/models/activity.model';
import { Category } from '@core/models/category.model';
import { ActivityService } from '@core/services/activity.service';
import { CategoryService } from '@core/services/category.service';
import { CategoryDialog } from '@shared/components/category-dialog/category-dialog';
import { ConfirmDialog, ConfirmDialogData } from '@shared/components/confirm-dialog/confirm-dialog';
import { CategoriesSection } from './categories-section';

const CATEGORIES: Category[] = [
  { id: 1, name: 'Maison', icon: 'home', color: '#ff0000', order: 0 },
  { id: 2, name: 'Santé', icon: 'favorite', color: '#00ff00', order: 1 },
  { id: 3, name: 'Voiture', icon: 'directions_car', color: '#0000ff', order: 2 },
];

function activity(id: number, categoryId: number): Activity {
  return { id, categoryId, title: `A${id}`, lastDoneAt: '2026-01-01', cycleInDays: 7 };
}

describe('CategoriesSection', () => {
  let fixture: ComponentFixture<CategoriesSection>;
  let categories: ReturnType<typeof signal<Category[]>>;
  let activities: ReturnType<typeof signal<Activity[]>>;
  let countActivities: ReturnType<typeof vi.fn>;
  let deleteWithActivities: ReturnType<typeof vi.fn>;
  let dialogOpen: ReturnType<typeof vi.fn>;
  let snackOpen: ReturnType<typeof vi.fn>;
  let confirmResult: boolean | undefined;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const items = (): HTMLElement[] =>
    Array.from(root().querySelectorAll('mat-list-item')) as HTMLElement[];
  const buttonByLabel = (label: string): HTMLButtonElement =>
    root().querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

  /** Données passées au ConfirmDialog (appel d'open avec ConfirmDialog). */
  const confirmData = (): ConfirmDialogData => {
    const call = dialogOpen.mock.calls.find(c => c[0] === ConfirmDialog);
    return (call?.[1] as { data: ConfirmDialogData }).data;
  };
  const confirmCalls = (): number =>
    dialogOpen.mock.calls.filter(c => c[0] === ConfirmDialog).length;

  beforeEach(async () => {
    categories = signal<Category[]>([...CATEGORIES]);
    activities = signal<Activity[]>([activity(1, 1), activity(2, 1), activity(3, 2)]);
    countActivities = vi.fn().mockResolvedValue(0);
    deleteWithActivities = vi.fn().mockResolvedValue(0);
    snackOpen = vi.fn();
    confirmResult = true;
    dialogOpen = vi.fn().mockImplementation(() => ({ afterClosed: () => of(confirmResult) }));

    await TestBed.configureTestingModule({
      imports: [CategoriesSection],
      providers: [
        {
          provide: CategoryService,
          useValue: {
            categories: categories.asReadonly(),
            countActivities,
            deleteWithActivities,
          },
        },
        { provide: ActivityService, useValue: { activities: activities.asReadonly() } },
        { provide: MatDialog, useValue: { open: dialogOpen } },
        { provide: MatSnackBar, useValue: { open: snackOpen } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriesSection);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  describe('liste', () => {
    it('affiche une ligne par catégorie avec son nom', () => {
      expect(items().length).toBe(3);
      expect(items()[0].textContent).toContain('Maison');
      expect(items()[1].textContent).toContain('Santé');
      expect(items()[2].textContent).toContain('Voiture');
    });

    it("affiche les compteurs d'activités (aucune, singulier, pluriel)", () => {
      expect(items()[0].textContent).toContain('2 activités');
      expect(items()[1].textContent).toContain('1 activité');
      expect(items()[1].textContent).not.toContain('1 activités');
      expect(items()[2].textContent).toContain('Aucune activité');
    });

    it('met à jour les compteurs quand les activités changent', async () => {
      activities.set([activity(9, 3)]);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(items()[0].textContent).toContain('Aucune activité');
      expect(items()[2].textContent).toContain('1 activité');
    });

    it('affiche un message quand il n’y a aucune catégorie', async () => {
      categories.set([]);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(items().length).toBe(0);
      expect(root().querySelector('.empty')?.textContent).toContain('Aucune catégorie');
    });
  });

  describe('accessibilité', () => {
    it('les boutons icône ont un aria-label incluant le nom de la catégorie', () => {
      for (const c of CATEGORIES) {
        expect(buttonByLabel(`Modifier la catégorie ${c.name}`)).not.toBeNull();
        expect(buttonByLabel(`Supprimer la catégorie ${c.name}`)).not.toBeNull();
      }
    });

    it('tous les boutons icône ont un aria-label non vide', () => {
      root()
        .querySelectorAll('button[mat-icon-button]')
        .forEach(b => expect(b.getAttribute('aria-label')?.trim()).toBeTruthy());
    });
  });

  describe('ajout et édition', () => {
    it('« Nouvelle catégorie » ouvre CategoryDialog sans catégorie', () => {
      const add = Array.from(root().querySelectorAll('mat-card-actions button')).find(b =>
        b.textContent?.includes('Nouvelle catégorie')
      ) as HTMLButtonElement;
      expect(add).toBeDefined();
      add.click();
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      expect(dialogOpen.mock.calls[0][0]).toBe(CategoryDialog);
      expect(dialogOpen.mock.calls[0][1].data).toEqual({});
      expect(dialogOpen.mock.calls[0][1].enterAnimationDuration).toBe('250ms');
    });

    it('éditer ouvre CategoryDialog avec la catégorie', () => {
      buttonByLabel('Modifier la catégorie Santé').click();
      expect(dialogOpen).toHaveBeenCalledTimes(1);
      expect(dialogOpen.mock.calls[0][0]).toBe(CategoryDialog);
      expect(dialogOpen.mock.calls[0][1].data).toEqual({ category: CATEGORIES[1] });
      expect(dialogOpen.mock.calls[0][1].enterAnimationDuration).toBe('250ms');
    });
  });

  describe('suppression', () => {
    const component = (): CategoriesSection => fixture.componentInstance;

    it('confirm false : rien supprimé, aucun snackbar', async () => {
      confirmResult = false;
      await component().onDelete(CATEGORIES[0]);
      expect(countActivities).toHaveBeenCalledWith(1);
      expect(deleteWithActivities).not.toHaveBeenCalled();
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('confirm fermé sans valeur (undefined) : rien supprimé', async () => {
      confirmResult = undefined;
      await component().onDelete(CATEGORIES[0]);
      expect(deleteWithActivities).not.toHaveBeenCalled();
    });

    it('catégorie vide + confirm true : deleteWithActivities puis snackbar simple', async () => {
      countActivities.mockResolvedValue(0);
      deleteWithActivities.mockResolvedValue(0);
      await component().onDelete(CATEGORIES[2]);
      expect(confirmCalls()).toBe(1);
      expect(confirmData().message).toContain('Voiture');
      expect(deleteWithActivities).toHaveBeenCalledWith(3);
      expect(snackOpen).toHaveBeenCalledWith('Catégorie supprimée', 'OK', expect.anything());
    });

    it('catégorie avec N activités : le message contient N, snackbar mentionne N', async () => {
      countActivities.mockResolvedValue(4);
      deleteWithActivities.mockResolvedValue(4);
      await component().onDelete(CATEGORIES[0]);
      expect(confirmData().message).toContain('4');
      expect(confirmData().destructive).toBe(true);
      expect(deleteWithActivities).toHaveBeenCalledWith(1);
      expect(snackOpen).toHaveBeenCalledTimes(1);
      expect(snackOpen.mock.calls[0][0]).toContain('4');
    });

    it('catégorie avec activités + confirm false : rien supprimé', async () => {
      countActivities.mockResolvedValue(2);
      confirmResult = false;
      await component().onDelete(CATEGORIES[0]);
      expect(deleteWithActivities).not.toHaveBeenCalled();
    });

    it('le clic sur le bouton supprimer déclenche la suppression', async () => {
      buttonByLabel('Supprimer la catégorie Voiture').click();
      await fixture.whenStable();
      await vi.waitFor(() => expect(deleteWithActivities).toHaveBeenCalledWith(3));
    });

    it('erreur de countActivities : snackbar, aucun dialogue, aucune suppression', async () => {
      countActivities.mockRejectedValue(new Error('boom'));
      await component().onDelete(CATEGORIES[0]);
      expect(snackOpen).toHaveBeenCalledTimes(1);
      expect(snackOpen.mock.calls[0][0]).toContain('Erreur');
      expect(confirmCalls()).toBe(0);
      expect(deleteWithActivities).not.toHaveBeenCalled();
    });

    it('erreur de deleteWithActivities : snackbar d’erreur', async () => {
      deleteWithActivities.mockRejectedValue(new Error('boom'));
      await component().onDelete(CATEGORIES[0]);
      expect(snackOpen).toHaveBeenCalledTimes(1);
      expect(snackOpen.mock.calls[0][0]).toContain('Erreur');
      expect(snackOpen.mock.calls[0][0]).not.toContain('supprimée');
    });

    it('catégorie sans id : ignorée', async () => {
      await component().onDelete({ name: 'X', icon: 'x', color: '#000' });
      expect(countActivities).not.toHaveBeenCalled();
      expect(dialogOpen).not.toHaveBeenCalled();
    });
  });
});
