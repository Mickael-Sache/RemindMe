import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Activity } from '@core/models/activity.model';
import { Category } from '@core/models/category.model';
import { ActivityService } from '@core/services/activity.service';
import { CategoryService } from '@core/services/category.service';

import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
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
});
