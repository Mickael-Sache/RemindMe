import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { remindmeDB } from '@core/db/app-db';
import { Settings } from './settings';

describe('Settings', () => {
  let component: Settings;
  let fixture: ComponentFixture<Settings>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Settings],
    }).compileComponents();

    fixture = TestBed.createComponent(Settings);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(async () => {
    await remindmeDB.delete();
    await remindmeDB.open();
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

  // Les chargements (CategoryService / ActivityService) et le snackbar d'échec relèvent de 12c :
  // Settings n'a pas de ngOnInit en 12b, donc rien à tester ici pour l'instant.
});
