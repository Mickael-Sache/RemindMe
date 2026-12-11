import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { Activity } from '@core/models/activity.model';
import { MotionService } from '@core/services/motion.service';
import { ActivityCard } from './activity-card';

const TODAY = '2026-06-15T10:00:00.000Z';
const NOT_DONE: Activity = {
  id: 1,
  categoryId: 1,
  title: 'Aspirateur',
  lastDoneAt: '2026-06-01',
  cycleInDays: 7,
};
const DONE: Activity = { ...NOT_DONE, lastMarkedDoneAt: TODAY };

describe('ActivityCard', () => {
  let fixture: ComponentFixture<ActivityCard>;
  let component: ActivityCard;
  let reducedMotion: ReturnType<typeof signal<boolean>>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const card = (): HTMLElement => el().querySelector('mat-card') as HTMLElement;
  const doneButton = (): HTMLButtonElement => el().querySelector('.btn-done') as HTMLButtonElement;

  function setActivity(activity: Activity): void {
    fixture.componentRef.setInput('activity', activity);
    fixture.detectChanges();
  }

  function fire(target: Element): void {
    target.dispatchEvent(new Event('animationend', { bubbles: true }));
    fixture.detectChanges();
  }

  async function create(initial: Activity): Promise<void> {
    fixture = TestBed.createComponent(ActivityCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('activity', initial);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00.000Z'));
    reducedMotion = signal(false);
    await TestBed.configureTestingModule({
      imports: [ActivityCard],
      providers: [{ provide: MotionService, useValue: { reducedMotion } }],
    }).compileComponents();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  describe('animation de complétion', () => {
    it('pas fait -> fait : justCompleted vrai et classe rm-card-complete', async () => {
      await create(NOT_DONE);
      expect(component.justCompleted()).toBe(false);
      expect(card().classList.contains('rm-card-complete')).toBe(false);

      setActivity(DONE);

      expect(component.justCompleted()).toBe(true);
      expect(card().classList.contains('rm-card-complete')).toBe(true);
    });

    it("premier rendu d'une activité déjà faite : faux", async () => {
      await create(DONE);
      expect(component.justCompleted()).toBe(false);
      expect(card().classList.contains('rm-card-complete')).toBe(false);
    });

    it('fait -> pas fait (annulation) : repasse à faux', async () => {
      await create(NOT_DONE);
      setActivity(DONE);
      expect(component.justCompleted()).toBe(true);

      setActivity(NOT_DONE);

      expect(component.justCompleted()).toBe(false);
      expect(card().classList.contains('rm-card-complete')).toBe(false);
    });

    it("changement d'input sans changement d'état (pas fait) : pas de déclenchement", async () => {
      await create(NOT_DONE);
      setActivity({ ...NOT_DONE, title: 'Autre titre' });
      expect(component.justCompleted()).toBe(false);
    });

    it("changement d'input sans changement d'état (déjà fait) : pas de déclenchement", async () => {
      await create(DONE);
      setActivity({ ...DONE, title: 'Autre titre' });
      expect(component.justCompleted()).toBe(false);
    });

    it("fait avant aujourd'hui -> fait aujourd'hui : déclenche", async () => {
      await create({ ...NOT_DONE, lastMarkedDoneAt: '2026-06-10T10:00:00.000Z' });
      setActivity(DONE);
      expect(component.justCompleted()).toBe(true);
    });

    it('animations réduites : pas de déclenchement', async () => {
      reducedMotion.set(true);
      await create(NOT_DONE);

      setActivity(DONE);

      expect(component.justCompleted()).toBe(false);
      expect(card().classList.contains('rm-card-complete')).toBe(false);
    });

    it('animationend sur la mat-card elle-même : repasse à faux', async () => {
      await create(NOT_DONE);
      setActivity(DONE);
      expect(component.justCompleted()).toBe(true);

      fire(card());

      expect(component.justCompleted()).toBe(false);
      expect(card().classList.contains('rm-card-complete')).toBe(false);
    });

    it('animationend venant de l’icône (bubbling) : reste vrai', async () => {
      await create(NOT_DONE);
      setActivity(DONE);

      fire(card().querySelector('mat-icon') as Element);

      expect(component.justCompleted()).toBe(true);
      expect(card().classList.contains('rm-card-complete')).toBe(true);
    });

    it('justCompleted est exposé en lecture seule (pas de set)', async () => {
      await create(NOT_DONE);
      expect('set' in component.justCompleted).toBe(false);
    });
  });

  describe('bouton « Fait »', () => {
    it('porte la classe rm-state-fade', async () => {
      await create(NOT_DONE);
      expect(doneButton().classList.contains('rm-state-fade')).toBe(true);
    });

    it('clic : émet markDone avec l’activité', async () => {
      await create(NOT_DONE);
      const emitted: Activity[] = [];
      component.markDone.subscribe(a => emitted.push(a));

      doneButton().click();

      expect(emitted).toEqual([NOT_DONE]);
      expect(doneButton().disabled).toBe(false);
      expect(doneButton().textContent).toContain('Fait');
    });

    it('activité faite : bouton désactivé, « Réalisé » et classe btn-done--completed', async () => {
      await create(DONE);
      expect(doneButton().disabled).toBe(true);
      expect(doneButton().textContent).toContain('Réalisé');
      expect(doneButton().textContent).toContain('check_circle');
      expect(doneButton().classList.contains('btn-done--completed')).toBe(true);
    });

    it('le passage à fait met à jour le bouton', async () => {
      await create(NOT_DONE);
      setActivity(DONE);
      expect(doneButton().disabled).toBe(true);
      expect(doneButton().textContent).toContain('Réalisé');
    });
  });

  it("clic sur l'en-tête : émet edit", async () => {
    await create(NOT_DONE);
    const emitted: Activity[] = [];
    component.edit.subscribe(a => emitted.push(a));
    (el().querySelector('mat-card-header') as HTMLElement).click();
    expect(emitted).toEqual([NOT_DONE]);
  });
});
