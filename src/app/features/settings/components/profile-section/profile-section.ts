import { Component, effect, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AvatarService } from '@core/services/avatar.service';
import { MAX_USER_NAME_LENGTH, UserService } from '@core/services/user.service';

export const DEFAULT_AVATAR_EMOJI = '😊';

function noWhitespaceValidator(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value ?? '';
  return value.length > 0 && value.trim().length === 0 ? { whitespace: true } : null;
}

// Same rule as UserService.updateProfile: the length applies to the trimmed name
function trimmedMaxLengthValidator(control: AbstractControl<string>): ValidationErrors | null {
  const length = (control.value ?? '').trim().length;
  return length > MAX_USER_NAME_LENGTH
    ? { maxlength: { requiredLength: MAX_USER_NAME_LENGTH, actualLength: length } }
    : null;
}

@Component({
  selector: 'app-profile-section',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './profile-section.html',
  styleUrl: './profile-section.scss',
})
export class ProfileSection {
  private readonly userService = inject(UserService);
  private readonly avatarService = inject(AvatarService);
  private readonly snackBar = inject(MatSnackBar);

  readonly maxNameLength = MAX_USER_NAME_LENGTH;
  readonly emojis = [
    '😊',
    '😀',
    '😎',
    '🤓',
    '🥳',
    '😴',
    '🤖',
    '👻',
    '🐱',
    '🐶',
    '🦊',
    '🐼',
    '🦄',
    '🌸',
    '🌈',
    '⭐',
  ];

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, trimmedMaxLengthValidator, noWhitespaceValidator]],
    avatar: ['', [Validators.required]],
  });
  readonly customEmoji = new FormControl('', { nonNullable: true });

  readonly saving = signal(false);
  readonly avatar = signal('');

  constructor() {
    const user = this.userService.currentUser;
    // Fill the form from the stored profile as long as the user has not touched it
    effect(() => {
      const current = user();
      if (current && this.form.pristine) {
        this.form.patchValue({ name: current.name, avatar: current.avatar });
        this.avatar.set(current.avatar);
      }
    });
  }

  isImage(avatar: string): boolean {
    return this.avatarService.isImageAvatar(avatar);
  }

  selectEmoji(emoji: string): void {
    this.setAvatar(emoji);
  }

  onCustomEmojiInput(): void {
    const value = this.customEmoji.value.trim();
    if (value.length === 0) return;
    const segments = Array.from(
      new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(value)
    );
    if (segments.length !== 1) {
      this.snackBar.open('Saisissez un seul emoji.', 'OK', { duration: 3000 });
      return;
    }
    this.setAvatar(value);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const dataUrl = await this.avatarService.fromFile(file);
      this.setAvatar(dataUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible d'importer l'image.";
      this.snackBar.open(message, 'OK', { duration: 4000 });
    }
  }

  removeImage(): void {
    this.setAvatar(DEFAULT_AVATAR_EMOJI);
  }

  async save(): Promise<void> {
    if (this.form.invalid || this.saving()) return;
    const { name, avatar } = this.form.getRawValue();
    this.saving.set(true);
    try {
      await this.userService.updateProfile(name, avatar);
      this.form.markAsPristine();
      this.snackBar.open('Profil enregistré', 'OK', { duration: 3000 });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur lors de l'enregistrement du profil.";
      this.snackBar.open(message, 'OK', { duration: 4000 });
    } finally {
      this.saving.set(false);
    }
  }

  private setAvatar(value: string): void {
    this.form.controls.avatar.setValue(value);
    this.form.controls.avatar.markAsDirty();
    this.avatar.set(value);
  }
}
