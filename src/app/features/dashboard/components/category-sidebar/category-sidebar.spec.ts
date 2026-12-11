import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Category } from '@core/models/category.model';
import { CategoryService } from '@core/services/category.service';
import { MotionService } from '@core/services/motion.service';
import { CategorySidebar } from './category-sidebar';

const CATEGORIES: Category[] = [
  { id: 1, name: 'Maison', icon: 'home', color: '#ff0000', order: 0 },
  { id: 2, name: 'Santé', icon: 'favorite', color: '#00ff00', order: 1 },
  { id: 3, name: 'Jardin', icon: 'park', color: '#0000ff', order: 2 },
];

describe('CategorySidebar', () => {
  let fixture: ComponentFixture<CategorySidebar>;
  let component: CategorySidebar;
  let reducedMotion: ReturnType<typeof signal<boolean>>;
  let categoriesSignal: ReturnType<typeof signal<Category[]>>;
  let reorder: ReturnType<typeof vi.fn>;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const button = (label: string): HTMLButtonElement =>
    root().querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const rows = (): HTMLElement[] => Array.from(root().querySelectorAll<HTMLElement>('.chip-row'));
  const enterDragMode = (): void => {
    root().querySelector<HTMLButtonElement>('.btn-reorder')!.click();
    fixture.detectChanges();
  };
  const click = async (label: string): Promise<void> => {
    button(label).click();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const fireAnimationEnd = (target: HTMLElement, animationName: string): void => {
    const event = new Event('animationend', { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: animationName });
    target.dispatchEvent(event);
  };

  beforeEach(async () => {
    reducedMotion = signal(false);
    categoriesSignal = signal<Category[]>([...CATEGORIES]);
    reorder = vi.fn().mockResolvedValue(undefined);

    await TestBed.configureTestingModule({
      imports: [CategorySidebar],
      providers: [
        { provide: MotionService, useValue: { reducedMotion } },
        { provide: CategoryService, useValue: { categories: categoriesSignal, reorder } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategorySidebar);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('categories', CATEGORIES);
    fixture.componentRef.setInput('activityCountByCategory', new Map<number, number>());
    fixture.componentRef.setInput('hiddenCategoryIds', new Set<number>());
    fixture.componentRef.setInput('shownEmptyCategoryIds', new Set<number>());
    fixture.detectChanges();
  });

  describe('boutons de réorganisation', () => {
    it('masque les boutons hors mode réorganisation', () => {
      expect(root().querySelectorAll('.chip-controls').length).toBe(0);
    });

    it('affiche des aria-label « Monter » / « Descendre » avec le nom de la catégorie', () => {
      enterDragMode();
      for (const c of CATEGORIES) {
        expect(button(`Monter ${c.name}`)).not.toBeNull();
        expect(button(`Descendre ${c.name}`)).not.toBeNull();
      }
    });

    it('applique la classe rm-controls-enter aux contrôles', () => {
      enterDragMode();
      expect(root().querySelectorAll('.chip-controls.rm-controls-enter').length).toBe(3);
    });

    it('désactive « Monter » sur la première et « Descendre » sur la dernière', () => {
      enterDragMode();
      expect(button('Monter Maison').disabled).toBe(true);
      expect(button('Descendre Maison').disabled).toBe(false);
      expect(button('Monter Jardin').disabled).toBe(false);
      expect(button('Descendre Jardin').disabled).toBe(true);
      expect(button('Monter Santé').disabled).toBe(false);
      expect(button('Descendre Santé').disabled).toBe(false);
    });
  });

  describe('échange et lastMove', () => {
    it('lastMove est null au départ', () => {
      expect(component.lastMove()).toBeNull();
    });

    it('renseigne lastMove après un déplacement vers le haut', async () => {
      enterDragMode();
      await click('Monter Santé');
      expect(component.lastMove()).toEqual({
        movedId: 2,
        displacedId: 1,
        direction: 'up',
        seq: 1,
      });
    });

    it('renseigne lastMove après un déplacement vers le bas', async () => {
      enterDragMode();
      await click('Descendre Santé');
      expect(component.lastMove()).toEqual({
        movedId: 2,
        displacedId: 3,
        direction: 'down',
        seq: 1,
      });
    });

    it('ne fait rien pour moveCategoryUp(0) et moveCategoryDown(dernier)', async () => {
      await component.moveCategoryUp(0);
      await component.moveCategoryDown(CATEGORIES.length - 1);
      expect(component.lastMove()).toBeNull();
      expect(reorder).not.toHaveBeenCalled();
      expect(categoriesSignal()).toEqual(CATEGORIES);
    });

    it('applique les classes de départ à la ligne déplacée et à la voisine (haut)', async () => {
      enterDragMode();
      await click('Monter Santé');
      expect(component.swapClass(2)).toBe('rm-swap-from-below-alt');
      expect(component.swapClass(1)).toBe('rm-swap-from-above-alt');
      expect(component.swapClass(3)).toBe('');
    });

    it('applique les classes de départ à la ligne déplacée et à la voisine (bas)', async () => {
      enterDragMode();
      await click('Descendre Santé');
      expect(component.swapClass(2)).toBe('rm-swap-from-above-alt');
      expect(component.swapClass(3)).toBe('rm-swap-from-below-alt');
      expect(component.swapClass(1)).toBe('');
    });

    it('reflète la classe dans le DOM de la ligne concernée', async () => {
      enterDragMode();
      await click('Descendre Maison');
      expect(rows().filter(r => r.className.includes('rm-swap-from-')).length).toBe(2);
    });

    it('alterne le suffixe -alt sur deux clics consécutifs', async () => {
      enterDragMode();
      await click('Descendre Maison');
      expect(component.swapClass(1)).toMatch(/-alt$/);
      expect(component.lastMove()?.seq).toBe(1);

      await click('Descendre Maison');
      expect(component.lastMove()?.seq).toBe(2);
      expect(component.swapClass(1)).toBe('rm-swap-from-above');
      expect(component.swapClass(1)).not.toMatch(/-alt$/);
    });

    it('renvoie une chaîne vide quand aucun échange n’a eu lieu', () => {
      expect(component.swapClass(1)).toBe('');
    });
  });

  describe('reduce-motion', () => {
    it('laisse lastMove à null mais effectue tout de même l’échange', async () => {
      reducedMotion.set(true);
      enterDragMode();
      await click('Monter Santé');

      expect(component.lastMove()).toBeNull();
      expect(component.swapClass(2)).toBe('');
      expect(categoriesSignal().map(c => c.id)).toEqual([2, 1, 3]);
      expect(reorder).toHaveBeenCalledWith([2, 1, 3]);
    });
  });

  describe('toggleDragMode', () => {
    it('remet lastMove à null et bascule le mode', async () => {
      enterDragMode();
      await click('Monter Santé');
      expect(component.lastMove()).not.toBeNull();

      component.toggleDragMode();
      expect(component.lastMove()).toBeNull();
      expect(component.isDragMode()).toBe(false);
    });
  });

  describe('classe du mode réorganisation', () => {
    it('ajoute puis retire category-sidebar--reorder au fil de toggleDragMode()', async () => {
      const aside = root().querySelector<HTMLElement>('aside.category-sidebar')!;
      expect(aside.classList.contains('category-sidebar--reorder')).toBe(false);

      component.toggleDragMode();
      await fixture.whenStable();
      expect(aside.classList.contains('category-sidebar--reorder')).toBe(true);

      component.toggleDragMode();
      await fixture.whenStable();
      expect(aside.classList.contains('category-sidebar--reorder')).toBe(false);
    });
  });

  describe('onSwapAnimationEnd', () => {
    beforeEach(async () => {
      enterDragMode();
      await click('Monter Santé'); // movedId = 2, displacedId = 1
    });

    it('remet lastMove à null pour la ligne déplacée, nom rm-swap-* et bonne cible', () => {
      const movedRow = rows()[1];
      fireAnimationEnd(movedRow, 'rm-swap-from-below-alt');
      expect(component.lastMove()).toBeNull();
    });

    it('ignore la fin d’animation de la ligne voisine (mauvais id)', () => {
      fireAnimationEnd(rows()[0], 'rm-swap-from-above-alt');
      expect(component.lastMove()).not.toBeNull();
    });

    it('ignore un autre nom d’animation', () => {
      fireAnimationEnd(rows()[1], 'rm-controls-enter');
      expect(component.lastMove()).not.toBeNull();
    });

    it('ignore un évènement issu d’un descendant (target !== currentTarget)', () => {
      const child = rows()[1].querySelector<HTMLElement>('mat-chip')!;
      fireAnimationEnd(child, 'rm-swap-from-below-alt');
      expect(component.lastMove()).not.toBeNull();
    });

    it('ne plante pas quand lastMove est déjà null', () => {
      component.toggleDragMode();
      expect(() => fireAnimationEnd(rows()[1], 'rm-swap-from-below')).not.toThrow();
      expect(component.lastMove()).toBeNull();
    });
  });

  describe('sortie du mode réorganisation', () => {
    it('retire les .chip-controls du DOM après « Terminer »', async () => {
      enterDragMode();
      expect(root().querySelectorAll('.chip-controls').length).toBe(3);

      root().querySelector<HTMLButtonElement>('.btn-reorder')!.click();
      fixture.detectChanges();

      expect(component.isDragMode()).toBe(false);
      await fixture.whenStable();

      // La sortie est immédiate par choix (D26) : aucune animation de sortie,
      // donc aucun animationend à simuler.
      expect(root().querySelectorAll('.chip-controls').length).toBe(0);
    });
  });

  describe('lignes conservées après échange', () => {
    // Le bug d'origine (animate.leave + déplacement @for) n'est pas reproductible
    // sous jsdom (getAnimations absent) : ce test garde seulement le comportement DOM.
    it('conserve le nombre de lignes et l’ordre après des échanges successifs', async () => {
      const names = (): string[] =>
        rows().map(r => r.querySelector('mat-chip')!.textContent!.trim());
      const syncParent = (): void => {
        fixture.componentRef.setInput('categories', categoriesSignal());
        fixture.detectChanges();
      };
      const expectNamesOnce = (expected: string[]): void => {
        expect(rows().length).toBe(3);
        const text = root().textContent!;
        for (const name of expected) {
          expect(text.split(name).length - 1).toBe(1);
        }
        expect(expected.map(n => names().findIndex(t => t.includes(n)))).toEqual(
          expected.map((_, i) => i)
        );
      };

      enterDragMode();

      await click('Monter Santé'); // Santé, Maison, Jardin
      syncParent();
      expectNamesOnce(['Santé', 'Maison', 'Jardin']);

      await click('Descendre Santé'); // Maison, Santé, Jardin
      syncParent();
      expectNamesOnce(['Maison', 'Santé', 'Jardin']);

      // Plusieurs clics d'affilée, sans resynchronisation intermédiaire.
      await click('Descendre Maison');
      await click('Descendre Maison');
      syncParent();
      const expected = categoriesSignal().map(c => c.name);
      expect(expected.length).toBe(3);
      expectNamesOnce(expected);
    });
  });

  describe('aria-label après échange', () => {
    it('les noms suivent les lignes réordonnées', async () => {
      enterDragMode();
      await click('Descendre Maison'); // ordre : Santé, Maison, Jardin
      // Le parent répercuterait l'ordre du service dans l'input.
      fixture.componentRef.setInput('categories', categoriesSignal());
      fixture.detectChanges();

      const labels = rows().map(r =>
        Array.from(r.querySelectorAll('button')).map(b => b.getAttribute('aria-label'))
      );
      expect(labels).toEqual([
        ['Monter Santé', 'Descendre Santé'],
        ['Monter Maison', 'Descendre Maison'],
        ['Monter Jardin', 'Descendre Jardin'],
      ]);
      expect(button('Monter Santé').disabled).toBe(true);
      expect(button('Descendre Maison').disabled).toBe(false);
      expect(button('Descendre Jardin').disabled).toBe(true);
    });
  });

  describe('filterToggled', () => {
    const chip = (index: number): HTMLElement =>
      rows()[index].querySelector<HTMLElement>('mat-chip')!;

    it('émet l’id de la catégorie hors mode réorganisation', () => {
      const emitted: number[] = [];
      component.filterToggled.subscribe(id => emitted.push(id));
      chip(1).click();
      chip(0).click();
      expect(emitted).toEqual([2, 1]);
    });

    it('n’émet rien en mode réorganisation', () => {
      const emitted: number[] = [];
      component.filterToggled.subscribe(id => emitted.push(id));
      enterDragMode();
      chip(1).click();
      expect(emitted).toEqual([]);
    });
  });

  describe('ordre et persistance', () => {
    it('met à jour l’ordre du service et appelle reorder après « Monter »', async () => {
      enterDragMode();
      await click('Monter Jardin');
      expect(categoriesSignal().map(c => c.id)).toEqual([1, 3, 2]);
      expect(reorder).toHaveBeenCalledTimes(1);
      expect(reorder).toHaveBeenCalledWith([1, 3, 2]);
    });

    it('met à jour l’ordre du service et appelle reorder après « Descendre »', async () => {
      enterDragMode();
      await click('Descendre Maison');
      expect(categoriesSignal().map(c => c.id)).toEqual([2, 1, 3]);
      expect(reorder).toHaveBeenCalledWith([2, 1, 3]);
    });

    it('émet orderChanged avec les ids dans le nouvel ordre', async () => {
      const emitted: number[][] = [];
      component.orderChanged.subscribe(ids => emitted.push(ids));
      await component.moveCategoryDown(0);
      expect(emitted).toEqual([[2, 1, 3]]);
    });

    it('ne modifie pas le tableau d’entrée', async () => {
      await component.moveCategoryDown(0);
      expect(CATEGORIES.map(c => c.id)).toEqual([1, 2, 3]);
    });
  });
});
