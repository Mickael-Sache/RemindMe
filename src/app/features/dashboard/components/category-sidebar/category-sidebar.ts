import { Component, Input, Output, EventEmitter, signal, inject } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CategoryService } from '@core/services/category.service';
import { Category } from '@core/models/category.model';
import { MotionService } from '@core/services/motion.service';

type SwapDirection = 'up' | 'down';

interface CategoryMove {
  /** Catégorie cliquée. */
  movedId: number;
  /** Voisine échangée. */
  displacedId: number;
  /** Sens de déplacement de la catégorie cliquée. */
  direction: SwapDirection;
  /** Compteur : alterne les keyframes pour rejouer l'animation à chaque clic. */
  seq: number;
}

@Component({
  selector: 'app-category-sidebar',
  standalone: true,
  imports: [MatChipsModule, MatIconModule, MatButtonModule],
  templateUrl: './category-sidebar.html',
  styleUrl: './category-sidebar.scss',
})
export class CategorySidebar {
  @Input({ required: true }) categories!: Category[];
  @Input({ required: true }) activityCountByCategory!: Map<number, number>;
  @Input({ required: true }) hiddenCategoryIds!: Set<number>;
  @Input({ required: true }) shownEmptyCategoryIds!: Set<number>;

  @Output() filterToggled = new EventEmitter<number>();
  @Output() orderChanged = new EventEmitter<number[]>();

  private categoryService = inject(CategoryService);
  private readonly motionService = inject(MotionService);

  isDragMode = signal<boolean>(false);

  private moveSeq = 0;
  private readonly _lastMove = signal<CategoryMove | null>(null);
  /** Dernier échange effectué, pour l'animation de glissement ; null hors animation. */
  readonly lastMove = this._lastMove.asReadonly();

  toggleDragMode(): void {
    this.isDragMode.set(!this.isDragMode());
    this._lastMove.set(null);
  }

  /** Classe d'animation d'une ligne pour le dernier échange ('' si non concernée). */
  swapClass(categoryId: number): string {
    const move = this._lastMove();
    if (!move) return '';
    let from: 'below' | 'above';
    if (categoryId === move.movedId) from = move.direction === 'up' ? 'below' : 'above';
    else if (categoryId === move.displacedId) from = move.direction === 'up' ? 'above' : 'below';
    else return '';
    return `rm-swap-from-${from}${move.seq % 2 === 1 ? '-alt' : ''}`;
  }

  /** Remet lastMove à null quand l'animation de la ligne déplacée se termine. */
  onSwapAnimationEnd(event: AnimationEvent, categoryId: number): void {
    if (event.target !== event.currentTarget) return;
    if (!event.animationName.startsWith('rm-swap-')) return;
    if (categoryId !== this._lastMove()?.movedId) return;
    this._lastMove.set(null);
  }

  private recordMove(
    movedId: number | undefined,
    displacedId: number | undefined,
    direction: SwapDirection
  ): void {
    if (this.motionService.reducedMotion() || movedId === undefined || displacedId === undefined) {
      return;
    }
    this._lastMove.set({ movedId, displacedId, direction, seq: ++this.moveSeq });
  }

  isCategoryVisible(categoryId: number): boolean {
    const hasActivities = (this.activityCountByCategory.get(categoryId) ?? 0) > 0;
    if (hasActivities) return !this.hiddenCategoryIds.has(categoryId);
    return this.shownEmptyCategoryIds.has(categoryId);
  }

  async moveCategoryUp(index: number): Promise<void> {
    if (index === 0) return;
    const reordered = [...this.categories];
    [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
    this.recordMove(reordered[index - 1].id, reordered[index].id, 'up');
    this.categoryService.categories.set([...reordered]);
    const orderedIds = reordered.filter(c => c.id !== undefined).map(c => c.id!);
    await this.categoryService.reorder(orderedIds);
    this.orderChanged.emit(orderedIds);
  }

  async moveCategoryDown(index: number): Promise<void> {
    if (index === this.categories.length - 1) return;
    const reordered = [...this.categories];
    [reordered[index], reordered[index + 1]] = [reordered[index + 1], reordered[index]];
    this.recordMove(reordered[index + 1].id, reordered[index].id, 'down');
    this.categoryService.categories.set([...reordered]);
    const orderedIds = reordered.filter(c => c.id !== undefined).map(c => c.id!);
    await this.categoryService.reorder(orderedIds);
    this.orderChanged.emit(orderedIds);
  }
}
