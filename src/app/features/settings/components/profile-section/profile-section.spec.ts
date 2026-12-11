import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { User } from '@core/models/user.model';
import { AvatarService } from '@core/services/avatar.service';
import { UserService } from '@core/services/user.service';
import { ProfileSection } from './profile-section';

const STORED_USER: User = {
  id: 1,
  name: 'Alice',
  avatar: '🦊',
  theme: 'dark',
  notificationsEnabled: false,
};

const IMAGE_AVATAR = 'data:image/webp;base64,AAAA';

function fileEvent(file: File | undefined): {
  event: Event;
  input: { files: File[] | undefined; value: string };
} {
  const input = { files: file ? [file] : undefined, value: 'C:\\fakepath\\a.png' };
  return { event: { target: input } as unknown as Event, input };
}

describe('ProfileSection (UserService mocké)', () => {
  let fixture: ComponentFixture<ProfileSection>;
  let component: ProfileSection;
  let currentUser: ReturnType<typeof signal<User | null>>;
  let updateProfile: ReturnType<typeof vi.fn>;
  let snackOpen: ReturnType<typeof vi.fn>;
  let avatarService: AvatarService;

  const submitButton = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;

  beforeEach(async () => {
    currentUser = signal<User | null>({ ...STORED_USER });
    updateProfile = vi.fn().mockResolvedValue(undefined);
    snackOpen = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ProfileSection],
      providers: [
        {
          provide: UserService,
          useValue: { currentUser: currentUser.asReadonly(), updateProfile },
        },
        { provide: MatSnackBar, useValue: { open: snackOpen } },
      ],
    }).compileComponents();

    avatarService = TestBed.inject(AvatarService);
    fixture = TestBed.createComponent(ProfileSection);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  describe('pré-remplissage', () => {
    it('remplit le formulaire depuis currentUser', () => {
      expect(component.form.getRawValue()).toEqual({ name: 'Alice', avatar: '🦊' });
      expect(component.avatar()).toBe('🦊');
      expect(component.form.pristine).toBe(true);
    });

    it("affiche le nom et l'aperçu emoji", () => {
      const input = fixture.nativeElement.querySelector(
        'input[formcontrolname="name"]'
      ) as HTMLInputElement;
      expect(input.value).toBe('Alice');
      expect(
        fixture.nativeElement.querySelector('.avatar-preview .avatar-emoji').textContent
      ).toContain('🦊');
    });

    it('suit un changement de currentUser tant que le formulaire est pristine', async () => {
      currentUser.set({ ...STORED_USER, name: 'Bob', avatar: '🐼' });
      fixture.detectChanges();
      await fixture.whenStable();
      expect(component.form.getRawValue()).toEqual({ name: 'Bob', avatar: '🐼' });
      expect(component.avatar()).toBe('🐼');
    });

    it('ne réécrit pas la saisie en cours (formulaire dirty)', async () => {
      component.form.controls.name.setValue('Saisie');
      component.form.controls.name.markAsDirty();
      currentUser.set({ ...STORED_USER, name: 'Bob' });
      fixture.detectChanges();
      await fixture.whenStable();
      expect(component.form.controls.name.value).toBe('Saisie');
    });

    it("affiche l'icône de repli quand aucun avatar", async () => {
      TestBed.resetTestingModule();
      currentUser = signal<User | null>(null);
      await TestBed.configureTestingModule({
        imports: [ProfileSection],
        providers: [
          {
            provide: UserService,
            useValue: { currentUser: currentUser.asReadonly(), updateProfile },
          },
          { provide: MatSnackBar, useValue: { open: snackOpen } },
        ],
      }).compileComponents();
      const empty = TestBed.createComponent(ProfileSection);
      empty.detectChanges();
      expect(empty.nativeElement.querySelector('.avatar-preview mat-icon').textContent).toContain(
        'account_circle'
      );
      expect(empty.componentInstance.form.invalid).toBe(true);
    });
  });

  describe('validation du nom', () => {
    it.each([
      ['vide', ''],
      ['espaces uniquement', '    '],
      ['plus de 30 caractères', 'a'.repeat(31)],
    ])('nom %s : formulaire invalide et bouton désactivé', (_label, value) => {
      component.form.controls.name.setValue(value);
      fixture.detectChanges();
      expect(component.form.controls.name.invalid).toBe(true);
      expect(component.form.invalid).toBe(true);
      expect(submitButton().disabled).toBe(true);
    });

    it('nom de 30 caractères accepté, bouton actif', () => {
      component.form.controls.name.setValue('a'.repeat(30));
      fixture.detectChanges();
      expect(component.form.valid).toBe(true);
      expect(submitButton().disabled).toBe(false);
    });

    it('28 caractères + 4 espaces : valide (longueur calculée sur le nom trimé)', () => {
      component.form.controls.name.setValue('a'.repeat(28) + '    ');
      expect(component.form.controls.name.valid).toBe(true);
    });

    it('31 caractères non blancs : invalide (erreur maxlength)', () => {
      component.form.controls.name.setValue('a'.repeat(31));
      expect(component.form.controls.name.hasError('maxlength')).toBe(true);
    });

    it('espaces uniquement : erreur whitespace', () => {
      component.form.controls.name.setValue('   ');
      expect(component.form.controls.name.hasError('whitespace')).toBe(true);
    });

    it("n'appelle pas updateProfile quand le formulaire est invalide", async () => {
      component.form.controls.name.setValue('');
      await component.save();
      expect(updateProfile).not.toHaveBeenCalled();
    });
  });

  describe("choix de l'avatar", () => {
    it('clic sur un emoji de la grille : valeur, aperçu et état pressé', () => {
      const btn = Array.from(
        fixture.nativeElement.querySelectorAll('.emoji-btn') as NodeListOf<HTMLButtonElement>
      ).find(b => b.getAttribute('aria-label') === "Choisir l'avatar 🐼") as HTMLButtonElement;
      btn.click();
      fixture.detectChanges();

      expect(component.form.controls.avatar.value).toBe('🐼');
      expect(component.form.controls.avatar.dirty).toBe(true);
      expect(btn.getAttribute('aria-pressed')).toBe('true');
      expect(
        fixture.nativeElement.querySelector('.avatar-preview .avatar-emoji').textContent
      ).toContain('🐼');
    });

    it('chaque bouton de la grille a un aria-label', () => {
      const buttons = fixture.nativeElement.querySelectorAll(
        '.emoji-btn'
      ) as NodeListOf<HTMLButtonElement>;
      expect(buttons.length).toBe(component.emojis.length);
      buttons.forEach(b => expect(b.getAttribute('aria-label')).toMatch(/^Choisir l'avatar /));
    });

    it('emoji libre : un seul graphème accepté', () => {
      component.customEmoji.setValue('🚀');
      component.onCustomEmojiInput();
      expect(component.form.controls.avatar.value).toBe('🚀');
      expect(component.avatar()).toBe('🚀');
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it.each([
      ['emoji composé (famille)', '👨‍👩‍👧‍👦'],
      ['drapeau arc-en-ciel', '🏳️‍🌈'],
    ])('emoji libre : %s compte pour un seul graphème', (_label, emoji) => {
      component.customEmoji.setValue(emoji);
      component.onCustomEmojiInput();
      expect(component.form.controls.avatar.value).toBe(emoji);
    });

    it.each([
      ['deux emojis', '😊😀'],
      ['du texte', 'ab'],
    ])('emoji libre : %s refusé avec snackbar, avatar inchangé', (_label, value) => {
      component.customEmoji.setValue(value);
      component.onCustomEmojiInput();
      expect(snackOpen).toHaveBeenCalledWith('Saisissez un seul emoji.', 'OK', expect.anything());
      expect(component.form.controls.avatar.value).toBe('🦊');
      expect(component.avatar()).toBe('🦊');
    });

    it('emoji libre vide ou espaces : ignoré sans message', () => {
      component.customEmoji.setValue('   ');
      component.onCustomEmojiInput();
      expect(snackOpen).not.toHaveBeenCalled();
      expect(component.avatar()).toBe('🦊');
    });
  });

  describe('image', () => {
    it('upload valide : aperçu image et valeur du formulaire', async () => {
      const fromFile = vi.spyOn(avatarService, 'fromFile').mockResolvedValue(IMAGE_AVATAR);
      const file = new File(['x'], 'a.png', { type: 'image/png' });
      const { event, input } = fileEvent(file);

      await component.onFileSelected(event);
      fixture.detectChanges();

      expect(fromFile).toHaveBeenCalledWith(file);
      expect(component.form.controls.avatar.value).toBe(IMAGE_AVATAR);
      expect(input.value).toBe('');
      const img = fixture.nativeElement.querySelector('.avatar-preview img') as HTMLImageElement;
      expect(img).not.toBeNull();
      expect(img.getAttribute('src')).toBe(IMAGE_AVATAR);
      expect(img.getAttribute('alt')).toBe('');
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('upload invalide : snackbar avec le message, avatar inchangé', async () => {
      vi.spyOn(avatarService, 'fromFile').mockRejectedValue(
        new Error('Image trop lourde (2 Mo maximum).')
      );
      const { event } = fileEvent(new File(['x'], 'a.gif', { type: 'image/gif' }));

      await component.onFileSelected(event);
      fixture.detectChanges();

      expect(snackOpen).toHaveBeenCalledWith(
        'Image trop lourde (2 Mo maximum).',
        'OK',
        expect.anything()
      );
      expect(component.form.controls.avatar.value).toBe('🦊');
      expect(component.avatar()).toBe('🦊');
      expect(fixture.nativeElement.querySelector('.avatar-preview img')).toBeNull();
    });

    it('upload en échec avec une valeur non-Error : message par défaut', async () => {
      vi.spyOn(avatarService, 'fromFile').mockRejectedValue('oops');
      const { event } = fileEvent(new File(['x'], 'a.png', { type: 'image/png' }));
      await component.onFileSelected(event);
      expect(snackOpen).toHaveBeenCalledWith(
        "Impossible d'importer l'image.",
        'OK',
        expect.anything()
      );
    });

    it('aucun fichier sélectionné : aucun appel, aucun message', async () => {
      const fromFile = vi.spyOn(avatarService, 'fromFile');
      const { event } = fileEvent(undefined);
      await component.onFileSelected(event);
      expect(fromFile).not.toHaveBeenCalled();
      expect(snackOpen).not.toHaveBeenCalled();
      expect(component.avatar()).toBe('🦊');
    });

    it("le bouton « Retirer l'image » n'existe qu'avec une image, et remet l'emoji par défaut", async () => {
      const removeBtn = (): HTMLButtonElement | undefined =>
        Array.from(
          fixture.nativeElement.querySelectorAll(
            '.image-actions button'
          ) as NodeListOf<HTMLButtonElement>
        ).find(b => b.textContent?.includes("Retirer l'image"));
      expect(removeBtn()).toBeUndefined();

      vi.spyOn(avatarService, 'fromFile').mockResolvedValue(IMAGE_AVATAR);
      await component.onFileSelected(
        fileEvent(new File(['x'], 'a.png', { type: 'image/png' })).event
      );
      fixture.detectChanges();
      expect(removeBtn()).toBeDefined();

      removeBtn()!.click();
      fixture.detectChanges();

      expect(component.form.controls.avatar.value).toBe('😊');
      expect(component.avatar()).toBe('😊');
      expect(removeBtn()).toBeUndefined();
      expect(fixture.nativeElement.querySelector('.avatar-preview img')).toBeNull();
    });
  });

  describe('enregistrement', () => {
    it("appelle updateProfile avec le nom et l'avatar saisis, puis snackbar et pristine", async () => {
      component.form.controls.name.setValue('Charlie');
      component.selectEmoji('🌈');

      await component.save();

      expect(updateProfile).toHaveBeenCalledTimes(1);
      expect(updateProfile).toHaveBeenCalledWith('Charlie', '🌈');
      expect(snackOpen).toHaveBeenCalledWith('Profil enregistré', 'OK', expect.anything());
      expect(component.form.pristine).toBe(true);
      expect(component.saving()).toBe(false);
    });

    it('enregistre une image importée', async () => {
      vi.spyOn(avatarService, 'fromFile').mockResolvedValue(IMAGE_AVATAR);
      await component.onFileSelected(
        fileEvent(new File(['x'], 'a.png', { type: 'image/png' })).event
      );
      await component.save();
      expect(updateProfile).toHaveBeenCalledWith('Alice', IMAGE_AVATAR);
    });

    it('soumission du formulaire via le bouton', async () => {
      submitButton().click();
      await fixture.whenStable();
      expect(updateProfile).toHaveBeenCalledWith('Alice', '🦊');
    });

    it('erreur : snackbar avec le message, saving repasse à false, formulaire reste dirty', async () => {
      updateProfile.mockRejectedValue(new Error('Erreur Dexie'));
      component.selectEmoji('🐱');

      await component.save();

      expect(snackOpen).toHaveBeenCalledWith('Erreur Dexie', 'OK', expect.anything());
      expect(snackOpen).not.toHaveBeenCalledWith(
        'Profil enregistré',
        expect.anything(),
        expect.anything()
      );
      expect(component.saving()).toBe(false);
      expect(component.form.dirty).toBe(true);
    });

    it('erreur non-Error : message par défaut', async () => {
      updateProfile.mockRejectedValue('boom');
      await component.save();
      expect(snackOpen).toHaveBeenCalledWith(
        "Erreur lors de l'enregistrement du profil.",
        'OK',
        expect.anything()
      );
    });

    it("ignore un second appel pendant l'enregistrement", async () => {
      let resolve!: () => void;
      updateProfile.mockReturnValue(new Promise<void>(r => (resolve = r)));
      const first = component.save();
      expect(component.saving()).toBe(true);
      await component.save();
      expect(updateProfile).toHaveBeenCalledTimes(1);
      resolve();
      await first;
    });
  });
});

describe('ProfileSection (UserService réel + fake-indexeddb)', () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  it('le nom est trimé et persisté en base puis reflété dans currentUser', async () => {
    const snackOpen = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ProfileSection],
      providers: [{ provide: MatSnackBar, useValue: { open: snackOpen } }],
    }).compileComponents();

    const id = await remindmeDB.users.add({
      name: 'Initial',
      avatar: '😊',
      theme: 'dark',
      notificationsEnabled: false,
    });
    const userService = TestBed.inject(UserService);
    await userService.getUser();

    const fixture = TestBed.createComponent(ProfileSection);
    fixture.detectChanges();
    await fixture.whenStable();
    const component = fixture.componentInstance;
    expect(component.form.controls.name.value).toBe('Initial');

    component.form.controls.name.setValue('  Alice  ');
    component.selectEmoji('🦊');
    await component.save();

    expect(snackOpen).toHaveBeenCalledWith('Profil enregistré', 'OK', expect.anything());
    expect(userService.currentUser()?.name).toBe('Alice');
    expect(userService.currentUser()?.avatar).toBe('🦊');
    const stored = await remindmeDB.users.get(id);
    expect(stored?.name).toBe('Alice');
    expect(stored?.avatar).toBe('🦊');
  });
});
