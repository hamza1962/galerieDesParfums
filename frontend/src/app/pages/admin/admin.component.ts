import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="container admin" dir="ltr" lang="fr">
      <header>
        <h1>Administration</h1>
        <button class="ghost" (click)="logout()">Se déconnecter</button>
      </header>
      <nav>
        <a routerLink="commandes" routerLinkActive="on">Commandes</a>
        <a routerLink="produits" routerLinkActive="on">Produits</a>
        <a routerLink="maisons" routerLinkActive="on">Maisons</a>
        <a routerLink="categories" routerLinkActive="on">Catégories</a>
        <a routerLink="promos" routerLinkActive="on">Promos</a>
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
