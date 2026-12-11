import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Activity } from '@core/models/activity.model';
import { Category } from '@core/models/category.model';
import { ActivityService } from '@core/services/activity.service';
import { CategoryService } from '@core/services/category.service';
import { ActivityDialog } from '@shared/components/activity-dialog/activity-dialog';
import { CategoryDialog } from '@shared/components/category-dialog/category-dialog';

import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let dialogOpen: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    dialogOpen = vi.fn();
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        { provide: MatDialog, useValue: { open: dialogOpen } },
        {
          provide: ActivityService,
          useValue: {
            activities: signal<Activity[]>([]),
            loadAll: vi.fn().mockResolvedValue(undefined),
            markAsDone: vi.fn().mockResolvedValue(undefined),
            undoMarkAsDone: vi.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: CategoryService,
          useValue: {
            categories: signal<Category[]>([]),
            loadAll: vi.fn().mockResolvedValue(undefined),
            reorder: vi.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it("conserve le bouton d'ajout de catégorie (FAB)", () => {
    const icons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.fab-container mat-icon')
    ).map(i => i.textContent?.trim());
    expect(icons).toContain('create_new_folder');
    expect(icons).toContain('add');
  });

  it("n'expose plus de méthode d'édition de catégorie", () => {
    expect('openEditCategory' in component).toBe(false);
  });

  it("n'affiche aucun bouton d'édition de catégorie dans la grille", () => {
    const grid = (fixture.nativeElement as HTMLElement).querySelector('app-activity-grid');
    expect(grid).not.toBeNull();
    expect(grid!.querySelector('mat-card-header button')).toBeNull();
  });

  it('donne un aria-label aux deux FAB', () => {
    const fabs = (fixture.nativeElement as HTMLElement).querySelector('.fab-container')!;
    const iconOf = (label: string): string | undefined =>
      fabs.querySelector(`button[aria-label="${label}"] mat-icon`)?.textContent?.trim();

    expect(iconOf('Ajouter une catégorie')).toBe('create_new_folder');
    expect(iconOf('Ajouter une activité')).toBe('add');
  });

  it('place le filtre des catégories avant la grille dans le DOM', () => {
    const host = fixture.nativeElement as HTMLElement;
    const sidebar = host.querySelector('app-category-sidebar')!;
    const main = host.querySelector('.dashboard-main')!;

    expect(sidebar.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  describe('modales de formulaire', () => {
    const category: Category = { id: 3, name: 'Jardin', icon: 'yard', color: '#4caf50' };
    const activity: Activity = {
      id: 1,
      categoryId: 3,
      title: 'Tondre',
      lastDoneAt: '2026-01-01',
      cycleInDays: 7,
    };

    it('openAddActivity : ActivityDialog, 480px, entrée 250 ms', () => {
      component.openAddActivity();
      expect(dialogOpen).toHaveBeenCalledWith(ActivityDialog, {
        data: {},
        width: '480px',
        enterAnimationDuration: '250ms',
      });
    });

    it('openAddActivityInCategory : catégorie présélectionnée, entrée 250 ms', () => {
      component.openAddActivityInCategory(category);
      expect(dialogOpen).toHaveBeenCalledWith(ActivityDialog, {
        data: { preselectedCategoryId: 3 },
        width: '480px',
        enterAnimationDuration: '250ms',
      });
    });

    it('openEditActivity : activité transmise, entrée 250 ms', () => {
      component.openEditActivity(activity);
      expect(dialogOpen).toHaveBeenCalledWith(ActivityDialog, {
        data: { activity },
        width: '480px',
        enterAnimationDuration: '250ms',
      });
    });

    it('openAddCategory : CategoryDialog, entrée 250 ms', () => {
      component.openAddCategory();
      expect(dialogOpen).toHaveBeenCalledWith(CategoryDialog, {
        data: {},
        width: '480px',
        enterAnimationDuration: '250ms',
      });
    });
  });
});
