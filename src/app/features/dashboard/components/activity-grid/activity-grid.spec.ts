import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { Activity } from '@core/models/activity.model';
import { Category } from '@core/models/category.model';
import { ActivityGrid } from './activity-grid';

const CATEGORIES: Category[] = [
  { id: 1, name: 'Maison', icon: 'home', color: '#ff0000', order: 0 },
  { id: 2, name: 'Santé', icon: 'favorite', color: '#00ff00', order: 1 },
];

describe('ActivityGrid', () => {
  let fixture: ComponentFixture<ActivityGrid>;
  let component: ActivityGrid;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    const activity: Activity = {
      id: 10,
      categoryId: 1,
      title: 'Aspirateur',
      lastDoneAt: '2026-01-01',
      cycleInDays: 7,
    };
    await TestBed.configureTestingModule({
      imports: [ActivityGrid],
    }).compileComponents();

    fixture = TestBed.createComponent(ActivityGrid);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('categories', CATEGORIES);
    fixture.componentRef.setInput('activitiesByCategory', new Map([[1, [activity]]]));
    fixture.componentRef.setInput(
      'activityCountByCategory',
      new Map([
        [1, 1],
        [2, 0],
      ])
    );
    fixture.detectChanges();
  });

  afterEach(async () => {
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  it("n'expose plus d'output d'édition de catégorie", () => {
    expect('editCategory' in component).toBe(false);
    expect('addActivity' in component).toBe(true);
    expect('editActivity' in component).toBe(true);
    expect('markActivityDone' in component).toBe(true);
  });

  it("n'affiche aucun bouton d'édition de catégorie dans l'en-tête des cartes", () => {
    root()
      .querySelectorAll('mat-card-header')
      .forEach(header => {
        expect(header.querySelector('button')).toBeNull();
        expect(header.textContent).not.toContain('edit');
      });
  });

  it('affiche une carte par catégorie avec son nom et son compteur', () => {
    const cards = root().querySelectorAll('mat-card.category-card');
    expect(cards.length).toBe(2);
    expect(cards[0].querySelector('.category-count')?.textContent?.trim()).toBe('1');
    expect(cards[1].querySelector('.category-count')?.textContent?.trim()).toBe('0');
    expect(cards[1].textContent).toContain('Aucune activité');
  });

  it('chaque carte de catégorie porte rm-card-enter et --stagger-index = son index', () => {
    const cards = Array.from(root().querySelectorAll<HTMLElement>('mat-card.category-card'));
    expect(cards.length).toBe(2);
    cards.forEach((card, index) => {
      expect(card.classList.contains('rm-card-enter')).toBe(true);
      expect(card.style.getPropertyValue('--stagger-index')).toBe(String(index));
    });
  });

  it("les cards d'activité n'ont pas de classe de stagger", () => {
    expect(root().querySelectorAll('app-activity-card .rm-card-enter').length).toBe(0);
  });

  it('le bouton « Ajouter » émet addActivity avec la catégorie', () => {
    const emitted: Category[] = [];
    component.addActivity.subscribe(c => emitted.push(c));
    const btn = root().querySelectorAll('.btn-add-activity')[1] as HTMLButtonElement;
    btn.click();
    expect(emitted).toEqual([CATEGORIES[1]]);
  });
});
