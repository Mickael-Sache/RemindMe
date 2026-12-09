import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { User } from '@core/models/user.model';
import { Theme, ThemeService } from '@core/services/theme.service';
import { UserService } from '@core/services/user.service';
import { Header } from './header';

const USER: User = {
  id: 1,
  name: 'Alice',
  avatar: '🦊',
  theme: 'light',
  notificationsEnabled: false,
};
const IMAGE_AVATAR = 'data:image/webp;base64,AAAA';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;
  let currentUser: ReturnType<typeof signal<User | null>>;
  let currentTheme: ReturnType<typeof signal<Theme>>;
  let toggleTheme: ReturnType<typeof vi.fn>;
  let snackOpen: ReturnType<typeof vi.fn>;

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const profileButton = (): HTMLButtonElement =>
    el().querySelector('.avatar-btn') as HTMLButtonElement;
  const themeButton = (): HTMLButtonElement =>
    Array.from(el().querySelectorAll('.header-actions button')).find(b =>
      /thème/.test(b.getAttribute('aria-label') ?? '')
    ) as HTMLButtonElement;

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    currentUser = signal<User | null>(null);
    currentTheme = signal<Theme>('light');
    toggleTheme = vi.fn().mockResolvedValue(undefined);
    snackOpen = vi.fn();

    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: { currentUser: currentUser.asReadonly() } },
        { provide: ThemeService, useValue: { currentTheme, toggleTheme } },
        { provide: MatSnackBar, useValue: { open: snackOpen } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    await render();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await remindmeDB.delete();
    await remindmeDB.open();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('avatar', () => {
    it('sans profil : icône account_circle et libellé générique', () => {
      expect(component.avatarKind()).toBe('none');
      expect(profileButton().querySelector('mat-icon')?.textContent).toContain('account_circle');
      expect(profileButton().querySelector('img')).toBeNull();
      expect(profileButton().querySelector('.avatar-emoji')).toBeNull();
      expect(profileButton().getAttribute('aria-label')).toBe('Profil et paramètres');
    });

    it('profil avec avatar vide : repli account_circle', async () => {
      currentUser.set({ ...USER, avatar: '' });
      await render();
      expect(component.avatarKind()).toBe('none');
      expect(profileButton().querySelector('mat-icon')?.textContent).toContain('account_circle');
    });

    it("avatar emoji : affiché, masqué aux lecteurs d'écran", async () => {
      currentUser.set({ ...USER });
      await render();

      expect(component.avatarKind()).toBe('emoji');
      const span = profileButton().querySelector('.avatar-emoji') as HTMLElement;
      expect(span.textContent).toContain('🦊');
      expect(span.getAttribute('aria-hidden')).toBe('true');
      expect(profileButton().querySelector('mat-icon')).toBeNull();
      expect(profileButton().querySelector('img')).toBeNull();
    });

    it('avatar image : <img> avec src et alt vide', async () => {
      currentUser.set({ ...USER, avatar: IMAGE_AVATAR });
      await render();

      expect(component.avatarKind()).toBe('image');
      const img = profileButton().querySelector('img.avatar-img') as HTMLImageElement;
      expect(img).not.toBeNull();
      expect(img.getAttribute('src')).toBe(IMAGE_AVATAR);
      expect(img.getAttribute('alt')).toBe('');
      expect(profileButton().querySelector('.avatar-emoji')).toBeNull();
      expect(profileButton().querySelector('mat-icon')).toBeNull();
    });

    it('se met à jour quand le signal currentUser change (emoji -> image -> aucun)', async () => {
      currentUser.set({ ...USER });
      await render();
      expect(profileButton().querySelector('.avatar-emoji')).not.toBeNull();

      currentUser.set({ ...USER, avatar: IMAGE_AVATAR });
      await render();
      expect(profileButton().querySelector('img')).not.toBeNull();
      expect(profileButton().querySelector('.avatar-emoji')).toBeNull();

      currentUser.set(null);
      await render();
      expect(profileButton().querySelector('mat-icon')?.textContent).toContain('account_circle');
    });
  });

  describe("animation d'entrée de l'avatar", () => {
    it('chaque variante (icône, emoji, image) porte la classe rm-avatar-enter', async () => {
      expect(profileButton().querySelector('mat-icon.rm-avatar-enter')).not.toBeNull();

      currentUser.set({ ...USER });
      await render();
      expect(profileButton().querySelector('.avatar-emoji.rm-avatar-enter')).not.toBeNull();

      currentUser.set({ ...USER, avatar: IMAGE_AVATAR });
      await render();
      expect(profileButton().querySelector('img.avatar-img.rm-avatar-enter')).not.toBeNull();
    });

    it('avatarKeys vaut la valeur de avatar, ou [""] sans profil', async () => {
      expect(component.avatarKeys()).toEqual(['']);
      currentUser.set({ ...USER });
      await render();
      expect(component.avatarKeys()).toEqual(['🦊']);
    });

    it('emoji -> autre emoji : le nœud est recréé', async () => {
      currentUser.set({ ...USER });
      await render();
      const before = profileButton().querySelector('.avatar-emoji');

      currentUser.set({ ...USER, avatar: '🐱' });
      await render();
      const after = profileButton().querySelector('.avatar-emoji');

      expect(after).not.toBe(before);
      expect(after?.textContent).toContain('🐱');
    });

    it('image -> autre image : le nœud est recréé', async () => {
      currentUser.set({ ...USER, avatar: IMAGE_AVATAR });
      await render();
      const before = profileButton().querySelector('img');

      currentUser.set({ ...USER, avatar: 'data:image/webp;base64,BBBB' });
      await render();
      const after = profileButton().querySelector('img');

      expect(after).not.toBe(before);
      expect(after?.getAttribute('src')).toBe('data:image/webp;base64,BBBB');
    });

    it('avatar inchangé (autre champ modifié) : le nœud est conservé', async () => {
      currentUser.set({ ...USER });
      await render();
      const before = profileButton().querySelector('.avatar-emoji');

      currentUser.set({ ...USER, name: 'Zoé' });
      await render();

      expect(profileButton().querySelector('.avatar-emoji')).toBe(before);
    });

    it('un seul élément d’avatar est présent à la fois', async () => {
      currentUser.set({ ...USER });
      await render();
      currentUser.set({ ...USER, avatar: '🐱' });
      await render();
      expect(profileButton().querySelectorAll('.rm-avatar-enter').length).toBe(1);
    });
  });

  describe('libellé du bouton profil', () => {
    it("inclut le nom de l'utilisateur", async () => {
      currentUser.set({ ...USER, name: 'Bob' });
      await render();
      expect(profileButton().getAttribute('aria-label')).toBe('Profil et paramètres de Bob');
      expect(component.profileLabel()).toContain('Bob');
    });

    it('suit le changement de nom', async () => {
      currentUser.set({ ...USER });
      await render();
      currentUser.set({ ...USER, name: 'Zoé' });
      await render();
      expect(profileButton().getAttribute('aria-label')).toContain('Zoé');
    });
  });

  describe('bouton thème', () => {
    it('a un aria-label selon le thème courant', async () => {
      expect(themeButton().getAttribute('aria-label')).toBe('Passer en thème sombre');
      expect(themeButton().querySelector('mat-icon')?.textContent).toContain('dark_mode');

      currentTheme.set('dark');
      await render();
      expect(themeButton().getAttribute('aria-label')).toBe('Passer en thème clair');
      expect(themeButton().querySelector('mat-icon')?.textContent).toContain('light_mode');
    });

    describe("animation de l'icône de thème", () => {
      const themeIcons = (): NodeListOf<Element> => themeButton().querySelectorAll('mat-icon');

      it("themeIconKeys vaut ['dark_mode'] en clair, ['light_mode'] en sombre", async () => {
        expect(component.themeIconKeys()).toEqual(['dark_mode']);
        currentTheme.set('dark');
        await render();
        expect(component.themeIconKeys()).toEqual(['light_mode']);
      });

      it('un seul mat-icon avec rm-theme-icon-enter, en clair comme en sombre', async () => {
        expect(themeIcons().length).toBe(1);
        expect(themeIcons()[0].classList.contains('rm-theme-icon-enter')).toBe(true);

        currentTheme.set('dark');
        await render();
        expect(themeIcons().length).toBe(1);
        expect(themeIcons()[0].classList.contains('rm-theme-icon-enter')).toBe(true);
      });

      it('clair -> sombre -> clair : nœud recréé avec la bonne icône et la bonne classe', async () => {
        const light = themeIcons()[0];

        currentTheme.set('dark');
        await render();
        const dark = themeIcons()[0];
        expect(dark).not.toBe(light);
        expect(dark.textContent).toContain('light_mode');
        expect(dark.classList.contains('rm-theme-icon-enter')).toBe(true);

        currentTheme.set('light');
        await render();
        const back = themeIcons()[0];
        expect(back).not.toBe(dark);
        expect(back.textContent).toContain('dark_mode');
        expect(back.classList.contains('rm-theme-icon-enter')).toBe(true);
      });

      it('même thème ré-émis : le nœud est conservé', async () => {
        const before = themeIcons()[0];
        currentTheme.set('light');
        await render();
        expect(themeIcons()[0]).toBe(before);
      });

      it("changement d'utilisateur (nom, avatar) : le nœud est conservé", async () => {
        const before = themeIcons()[0];
        currentUser.set({ ...USER });
        await render();
        currentUser.set({ ...USER, name: 'Zoé', avatar: '🐱' });
        await render();
        expect(themeIcons()[0]).toBe(before);
      });

      it('aria-label mis à jour après bascule, bouton conservé', async () => {
        const button = themeButton();
        currentTheme.set('dark');
        await render();
        expect(themeButton()).toBe(button);
        expect(button.getAttribute('aria-label')).toBe('Passer en thème clair');
        currentTheme.set('light');
        await render();
        expect(button.getAttribute('aria-label')).toBe('Passer en thème sombre');
      });
    });

    it('clic : appelle toggleTheme, sans snackbar en cas de succès', async () => {
      themeButton().click();
      await fixture.whenStable();
      expect(toggleTheme).toHaveBeenCalledTimes(1);
      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('onToggleTheme : erreur -> snackbar', async () => {
      toggleTheme.mockRejectedValue(new Error('Dexie'));
      await component.onToggleTheme();
      expect(snackOpen).toHaveBeenCalledWith(
        'Erreur lors de la sauvegarde du thème.',
        'OK',
        expect.anything()
      );
    });
  });
});
