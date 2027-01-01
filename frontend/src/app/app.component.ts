import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ApiService } from './core/api.service';
import { CartService } from './core/cart.service';
import { I18nService, TranslatePipe } from './core/i18n.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  host: { '[class.admin]': 'admin()' },
})
export class AppComponent {
  readonly i18n = inject(I18nService);
  readonly cart = inject(CartService);
  private api = inject(ApiService);
  readonly info = toSignal(this.api.shopInfo());
  readonly labels = toSignal(this.api.labels(), { initialValue: [] });
  /** Menu principal : Homme, Femme, Unisexe et Décante ; les autres labels sont dans le menu latéral. */
  readonly navLabels = computed(() => this.labels().filter(l => l.sexe || l.decante));
  /** Pages d'administration : le menu de la boutique n'y est pas affiché. */
  readonly admin = toSignal(inject(Router).events.pipe(
    filter(e => e instanceof NavigationEnd),
    map(e => /^\/admin(\/|\?|#|$)/.test(e.urlAfterRedirects))), { initialValue: location.pathname.startsWith('/admin') });
  readonly menuOpen = signal(false);
  readonly exact = { paths: 'exact', queryParams: 'exact', matrixParams: 'ignored', fragment: 'ignored' } as const;

  @HostListener('document:keydown.escape') closeMenu() { this.menuOpen.set(false); }
  closeOnLink(e: Event) { if ((e.target as HTMLElement).closest('a')) this.menuOpen.set(false); }
  readonly year = new Date().getFullYear();
  readonly whatsapp = computed(() => {
    const s = this.info();
    return s ? `https://wa.me/${s.whatsappNumber}` : null;
  });
}
