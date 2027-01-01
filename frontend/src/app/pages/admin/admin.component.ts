import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { TranslatePipe } from '../../core/i18n.service';
import './admin-texts';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <div class="container admin">
      <header>
        <h1>{{ 'admin.title' | t }}</h1>
        <button class="ghost" (click)="logout()">{{ 'admin.logout' | t }}</button>
      </header>
      <nav>
        <a routerLink="commandes" routerLinkActive="on">{{ 'admin.orders' | t }}</a>
        <a routerLink="produits" routerLinkActive="on">{{ 'admin.products' | t }}</a>
        <a routerLink="maisons" routerLinkActive="on">{{ 'admin.maisons' | t }}</a>
        <a routerLink="labels" routerLinkActive="on">{{ 'admin.labels' | t }}</a>
        <a routerLink="generic-packs" routerLinkActive="on">{{ 'admin.genericPacks' | t }}</a>
        <a routerLink="generic-parfums" routerLinkActive="on">{{ 'admin.genericPerfumes' | t }}</a>
        <a routerLink="promos" routerLinkActive="on">{{ 'admin.promos' | t }}</a>
      </nav>
      <router-outlet />
    </div>
  `,
  styles: [`
    header { display: flex; justify-content: space-between; align-items: center; }
    nav { display: flex; gap: .5rem; border-bottom: 1px solid var(--line); margin-bottom: 1.5rem; flex-wrap: wrap; }
    nav a { padding: .7rem 1rem; text-decoration: none; color: var(--muted); border-bottom: 2px solid transparent; }
    nav a.on { color: var(--ink); border-color: var(--accent); font-weight: 600; }
  `],
})
export class AdminComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  logout() {
    this.api.logout().subscribe({ complete: () => this.done(), error: () => this.done() });
  }
  private done() { this.auth.setToken(null); this.router.navigate(['/']); }
}
