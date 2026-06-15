import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="app">
      <router-outlet></router-outlet>

      <nav class="bottom-nav" *ngIf="!isPublicRoute()">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}" class="nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>
          <span>Lotes</span>
        </a>
        <a routerLink="/registrar" routerLinkActive="active" class="nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          <span>Registrar</span>
        </a>
        <a routerLink="/historial" routerLinkActive="active" class="nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="6" height="10" rx="1"/><rect x="9" y="4" width="6" height="16" rx="1"/><rect x="16" y="9" width="6" height="8" rx="1"/></svg>
          <span>Historial</span>
        </a>
        <a routerLink="/inspector" routerLinkActive="active" class="nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-9.618 5.04L2 8c0 5.591 3.824 10.29 9 11.622C16.176 18.29 20 13.591 20 8l-.382-.016z"/></svg>
          <span>Inspector</span>
        </a>
        <a routerLink="/verificaciones" routerLinkActive="active" class="nav-item">
          <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
          <span>Verificar</span>
        </a>
      </nav>
    </div>
  `
})
export class AppComponent {
  constructor(private router: Router) {}
  isPublicRoute(): boolean {
    return this.router.url.startsWith('/verificar/');
  }
}
