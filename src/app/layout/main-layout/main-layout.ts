import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs/operators';

import { Header } from '@layout/header/header';
import { Sidebar } from '@layout/sidebar/sidebar';
import { BottomNav } from '@layout/bottom-nav/bottom-nav';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, AsyncPipe, Header, Sidebar, BottomNav],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayout {
  private breakpointObserver = inject(BreakpointObserver);

  // Même valeur que $mobile-max (src/styles/_breakpoints.scss) : à modifier ensemble.
  isMobile$ = this.breakpointObserver
    .observe('(max-width: 767px)')
    .pipe(map(result => result.matches));
}
