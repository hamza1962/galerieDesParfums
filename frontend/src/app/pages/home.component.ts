import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { SeoService } from '../core/seo.service';
import { ProductCardComponent } from '../shared/product-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ProductCardComponent],
  template: `
    <section class="hero">
      <div class="container">
        <h1>{{ 'home.title' | t }}</h1>
        <p>{{ 'home.subtitle' | t }}</p>
        <a routerLink="/boutique" class="btn">{{ 'home.cta' | t }}</a>
      </div>
    </section>

    <section class="container">
      <h2>{{ 'home.categories' | t }}</h2>
      <div class="cats">
        @for (c of categories(); track c.id) {
          <a class="cat" [routerLink]="['/boutique']" [queryParams]="{ categorie: c.slug }">{{ i18n.pick(c, 'name') }}</a>
        }
      </div>
    </section>

    <section class="container">
      <h2>{{ 'home.featured' | t }}</h2>
      <div class="grid">
        @for (p of featured(); track p.id) { <app-product-card [product]="p" /> }
      </div>
    </section>

    @if (info(); as s) {
      <section class="container why">
        <h2>{{ 'home.why' | t }}</h2>
        <ul>
          <li>💵 {{ 'why.cod' | t }}</li>
          <li>🚚 {{ 'why.delivery' | t: { local: s.localDeliveryFee, other: s.otherDeliveryFee, city: s.localCity } }}</li>
          <li>🎁 {{ 'why.sample' | t: { threshold: s.freeSampleThreshold } }}</li>
          <li>💬 {{ 'why.whatsapp' | t }}</li>
        </ul>
      </section>
    }
  `,
  styles: [`
    .hero { background: radial-gradient(circle at 85% 20%, #a51cbf 0, transparent 45%), linear-gradient(135deg, #3b0a4a, #78028f); color: #fff; padding: 5rem 0; margin-bottom: 2rem; }
    .hero h1 { line-height: 1.1; font-family: var(--serif); font-size: clamp(2rem, 5vw, 3.2rem); font-weight: 500; margin: 0 0 1rem; max-width: 18ch; }
    .hero p { max-width: 46ch; opacity: .9; margin-bottom: 2rem; }
    .hero .btn { background: #fff; color: var(--plum); }
    section { margin-bottom: 3rem; }
    .cats { display: flex; flex-wrap: wrap; gap: .75rem; }
    .cat { padding: .7rem 1.2rem; border: 1px solid var(--line); border-radius: 99px; text-decoration: none; color: inherit; background: #fff; }
    .cat:hover { border-color: var(--accent); color: var(--accent); }
    .why ul { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
    .why li { background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 1.2rem; }
  `],
})
export class HomeComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private seo = inject(SeoService);
  readonly categories = toSignal(this.api.categories(), { initialValue: [] });
  readonly featured = toSignal(this.api.products().pipe(map(ps => ps.filter(p => p.featured).slice(0, 8))), { initialValue: [] });
  readonly info = toSignal(this.api.shopInfo());

  constructor() {
    effect(() => this.seo.set(this.i18n.t('brand') + ' – ' + this.i18n.t('tagline'), this.i18n.t('home.subtitle'), {
      '@context': 'https://schema.org', '@type': 'Store', name: 'Galerie des Parfums – رواق العطور', logo: location.origin + '/logo.png',
      paymentAccepted: 'Cash', areaServed: 'MA', currenciesAccepted: 'MAD',
    }));
  }
}
