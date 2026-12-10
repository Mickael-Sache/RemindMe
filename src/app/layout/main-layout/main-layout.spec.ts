import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { MainLayout } from './main-layout';

describe('MainLayout', () => {
  async function render(matches: boolean) {
    const observe = vi.fn().mockReturnValue(of({ matches, breakpoints: {} }));

    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [provideRouter([]), { provide: BreakpointObserver, useValue: { observe } }],
    }).compileComponents();

    const fixture: ComponentFixture<MainLayout> = TestBed.createComponent(MainLayout);
    await fixture.whenStable();
    return { fixture, observe, el: fixture.nativeElement as HTMLElement };
  }

  it('should create', async () => {
    const { fixture } = await render(false);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('mobile : bottom-nav présente, sidebar absente', async () => {
    const { el, observe } = await render(true);

    expect(observe).toHaveBeenCalledWith('(max-width: 767px)');
    expect(el.querySelector('app-bottom-nav')).not.toBeNull();
    expect(el.querySelector('app-sidebar')).toBeNull();
  });

  it('bureau : sidebar présente, bottom-nav absente', async () => {
    const { el } = await render(false);

    expect(el.querySelector('app-sidebar')).not.toBeNull();
    expect(el.querySelector('app-bottom-nav')).toBeNull();
  });
});
