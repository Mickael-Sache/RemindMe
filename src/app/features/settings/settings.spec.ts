import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Activity } from '@core/models/activity.model';
import { Category } from '@core/models/category.model';
import { ActivityService } from '@core/services/activity.service';
import { CategoryService } from '@core/services/category.service';
import { Settings } from './settings';

describe('Settings', () => {
  let component: Settings;
  let fixture: ComponentFixture<Settings>;
  let categoriesLoadAll: ReturnType<typeof vi.fn>;
  let activitiesLoadAll: ReturnType<typeof vi.fn>;
  let snackOpen: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    categoriesLoadAll = vi.fn().mockResolvedValue(undefined);
    activitiesLoadAll = vi.fn().mockResolvedValue(undefined);
    snackOpen = vi.fn();

    await TestBed.configureTestingModule({
      imports: [Settings],
      providers: [
        {
          provide: CategoryService,
          useValue: {
            categories: signal<Category[]>([]).asReadonly(),
            loadAll: categoriesLoadAll,
            countActivities: vi.fn().mockResolvedValue(0),
            deleteWithActivities: vi.fn().mockResolvedValue(0),
          },
        },
        {
          provide: ActivityService,
          useValue: {
            activities: signal<Activity[]>([]).asReadonly(),
            loadAll: activitiesLoadAll,
          },
        },
        { provide: MatSnackBar, useValue: { open: snackOpen } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Settings);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('affiche un unique h1 « Paramètres »', () => {
    const h1 = fixture.nativeElement.querySelectorAll('h1') as NodeListOf<HTMLElement>;
    expect(h1.length).toBe(1);
    expect(h1[0].textContent).toContain('Paramètres');
  });

  it('affiche les sections Profil et Préférences', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-profile-section')).not.toBeNull();
    expect(el.querySelector('app-preferences-section')).not.toBeNull();
    expect(el.querySelector('#profile-title')?.textContent).toContain('Profil');
    expect(el.querySelector('#preferences-title')?.textContent).toContain('Préférences');
  });

  it('affiche les sections Catégories et Données', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-categories-section')).not.toBeNull();
    expect(el.querySelector('app-data-section')).not.toBeNull();
  });

  it('charge les catégories et les activités à l’initialisation', () => {
    expect(categoriesLoadAll).toHaveBeenCalledTimes(1);
    expect(activitiesLoadAll).toHaveBeenCalledTimes(1);
  });

  it('affiche un snackbar si un chargement échoue', async () => {
    categoriesLoadAll.mockRejectedValue(new Error('boom'));

    await component.ngOnInit();

    expect(snackOpen).toHaveBeenCalled();
  });
});
