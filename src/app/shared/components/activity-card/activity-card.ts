import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ReminderBadge } from '@shared/components/reminder-badge/reminder-badge';
import { ReminderService } from '@core/services/reminder.service';
import { MotionService } from '@core/services/motion.service';
import { Activity } from '@core/models/activity.model';

@Component({
  selector: 'app-activity-card',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, ReminderBadge],
  templateUrl: './activity-card.html',
  styleUrl: './activity-card.scss',
})
export class ActivityCard implements OnChanges {
  @Input({ required: true }) activity!: Activity;
  @Output() edit = new EventEmitter<Activity>();
  @Output() markDone = new EventEmitter<Activity>();

  reminderService = inject(ReminderService);
  private readonly motionService = inject(MotionService);

  private readonly _justCompleted = signal(false);
  /** true juste après le passage à « fait aujourd'hui », jusqu'à la fin de l'animation. */
  readonly justCompleted = this._justCompleted.asReadonly();

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['activity'];
    if (!change || change.firstChange) return;

    const wasDone = this.reminderService.isDoneToday(change.previousValue as Activity);
    const isDone = this.reminderService.isDoneToday(this.activity);

    if (!wasDone && isDone) {
      // Déclenché par l'objet mis à jour après écriture réussie, jamais au premier rendu
      this._justCompleted.set(!this.motionService.reducedMotion());
    } else if (wasDone && !isDone) {
      this._justCompleted.set(false);
    }
  }

  /** Remet justCompleted à false quand l'animation de la card elle-même se termine. */
  onCompletionAnimationEnd(event: AnimationEvent): void {
    if (event.target !== event.currentTarget) return;
    this._justCompleted.set(false);
  }
}
