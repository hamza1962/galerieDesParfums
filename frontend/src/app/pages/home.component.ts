import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { SeoService } from '../core/seo.service';
import { MaisonCardComponent, productByMaison } from '../shared/maison-card.component';
import { ProductCardComponent } from '../shared/product-card.component';
import { ProductImageComponent } from '../shared/product-image.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ProductCardComponent, ProductImageComponent, MaisonCardComponent],
  template: `
    <h1 class="sr-only">{{ 'home.title' | t }}</h1>

    @if (slide(); as p) {
      <section class="hero" [attr.aria-label]="'home.featured' | t">
        @if (slides().length > 1) {
          <button type="button" class="arrow prev" (click)="go(-1)" [attr.aria-label]="'home.prev' | t">‹</button>
          <button type="button" class="arrow next" (click)="go(1)" [attr.aria-label]="'home.next' | t">›</button>
        }
        @for (s of [p]; track s.id) {
          <div class="container slide">
            <div class="text">
              <h2>{{ i18n.pick(s, 'name') }}</h2>
              <p>{{ i18n.pick(s, 'description') }}</p>
              <a [routerLink]="['/parfum', s.slug]" class="btn">{{ 'home.discover' | t }}</a>
            </div>
            <app-product-image [product]="s" class="visual" />
          </div>
        }
        @if (slides().length > 1) {
          <div class="dots">
            @for (s of slides(); track s.id; let i = $index) {
              <button type="button" [class.on]="i === index()" [attr.aria-current]="i === index() || null" (click)="index.set(i)"
                      [attr.aria-label]="i18n.pick(s, 'name')"></button>
            }
          </div>
        }
      </section>
    }

    <section class="tiles">
      <h2 class="sr-only">{{ 'home.labels' | t }}</h2>
      @for (t of tiles(); track t.label.id) {
        <a class="tile" routerLink="/boutique" [queryParams]="{ labels: t.label.slug }">
          <span><strong>{{ i18n.pick(t.label, 'name') }}</strong><small>{{ 'home.more' | t }}</small></span>
          <app-product-image [product]="t.product" />
        </a>
      }
    </section>

    @for (s of sections(); track s.label.id) {
      <section class="container products">
        <h2 class="title">{{ 'home.section' | t: { name: i18n.pick(s.label, 'name') } }}</h2>
        <div class="grid">
          @for (p of s.products; track p.id) { <app-product-card [product]="p" /> }
        </div>
      </section>
    }

    @if (info(); as s) {
      <section class="container why">
        <h2 class="title">{{ 'home.why' | t }}</h2>
        <ul>
          <li>{{ 'why.cod' | t }}</li>
          <li>{{ 'why.delivery' | t: { local: s.localDeliveryFee, other: s.otherDeliveryFee, city: s.localCity } }}</li>
          <li>{{ 'why.sample' | t: { threshold: s.freeSampleThreshold } }}</li>
          <li>{{ 'why.whatsapp' | t }}</li>
        </ul>
      </section>
    }

    @if (maisons().length) {
      <section class="container">
        <h2 class="title">{{ 'maisons.title' | t }}</h2>
        <div class="grid">
          @for (m of maisons().slice(0, 8); track m.id) { <app-maison-card [maison]="m" [product]="maisonImages().get(m.slug!)" /> }
        </div>
        <p class="all"><a routerLink="/maisons" class="btn">{{ 'maisons.all' | t }}</a></p>
      </section>
    }
  `,
  styles: [`
    .hero { position: relative; background: var(--soft); margin-bottom: 1.2rem; }
    .slide { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 3rem; min-height: 580px; padding-block: 2rem 4rem; animation: fade .5s; }
    @keyframes fade { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .slide { animation: none; } }
    .text h2 { font-size: clamp(2.2rem, 5vw, 4.2rem); line-height: 1.1; margin: 0 0 1.4rem; }
    .text p { color: var(--accent); font-size: 1.1rem; line-height: 1.7; margin: 0 0 2.6rem; max-width: 44ch; }
    .visual { height: 470px; width: 100%; aspect-ratio: auto; background: transparent; }
    .arrow { position: absolute; top: 50%; translate: 0 -50%; z-index: 2; background: none; border: 0; font-size: 2.6rem; line-height: 1; color: var(--ink); padding: .5rem 1rem; }
    .prev { inset-inline-start: 0; } .next { inset-inline-end: 0; }
    .dots { position: absolute; bottom: 1.2rem; inset-inline: 0; display: flex; justify-content: center; gap: .1rem; }
    .dots button { display: flex; align-items: center; background: none; border: 0; padding: .6rem .45rem; }
    .dots button::after { content: ''; width: 10px; height: 10px; border-radius: 5px; background: var(--accent); opacity: .3; transition: width .2s, opacity .2s; }
    .dots button:hover::after { opacity: .6; }
    .dots button.on::after { width: 30px; opacity: 1; }

    .tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.2rem; padding: 0 1.2rem; margin-bottom: 4.5rem; }
    .tile { display: flex; align-items: center; justify-content: space-between; background: var(--soft); min-height: 200px; padding: 1rem 1.8rem; color: var(--ink); text-decoration: none; overflow: hidden; }
    .tile strong { display: block; font-size: 1.6rem; font-weight: 400; }
    .tile small { display: inline-block; margin-top: .5rem; font-size: .8rem; font-weight: 600; text-transform: uppercase; border-bottom: 1px solid var(--accent); }
    .tile app-product-image { width: 130px; flex: none; background: transparent; transition: scale .4s; }
    .tile:hover app-product-image { scale: 1.08; }

    .products { margin-bottom: 4.5rem; }
    .why { margin-bottom: 4rem; }
    .why ul { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.2rem; }
    .why li { background: var(--soft); border-top: 2px solid var(--accent); padding: 1.4rem; }
    .all { text-align: center; margin: 2rem 0 0; }

    @media (max-width: 900px) { .tiles { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 700px) {
      .slide { grid-template-columns: 1fr; gap: 1rem; min-height: 0; padding-inline: 2.4rem; text-align: center; }
      .text { order: 2; } .text p { font-size: 1rem; margin-bottom: 1.6rem; }
      .visual { height: 280px; }
      .arrow { padding: .5rem; top: 30%; }
      .tiles { gap: .7rem; padding: 0 .8rem; margin-bottom: 3rem; }
      .tile { min-height: 120px; padding: .6rem .9rem; }
      .tile strong { font-size: 1.05rem; } .tile small { font-size: .68rem; }
      .tile app-product-image { width: 62px; }
    }
  `],
})
export class HomeComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private seo = inject(SeoService);
  private labels = toSignal(this.api.labels(), { initialValue: [] });
  /** Produits avec photo d'abord : ils illustrent le carrousel et les tuiles. */
  private products = toSignal(this.api.products().pipe(
    map(ps => [...ps].sort((a, b) => Number(!!b.imageUrl) - Number(!!a.imageUrl)))), { initialValue: [] });
  readonly maisons = toSignal(this.api.maisons(), { initialValue: [] });
  readonly maisonImages = computed(() => productByMaison(this.products()));
  readonly info = toSignal(this.api.shopInfo());

  /** Carrousel : les produits mis en avant dans l'admin. */
  readonly slides = computed(() => {
    const featured = this.products().filter(p => p.featured);
    return (featured.length ? featured : this.products()).slice(0, 4);
  });
  readonly index = signal(0);
  readonly slide = computed(() => this.slides()[this.index()]);

  private byLabel = computed(() => this.labels()
    .map(label => ({ label, products: this.products().filter(p => p.labels.some(l => l.id === label.id)) }))
    .filter(x => x.products.length)
    .sort((a, b) => Number(!!b.label.sexe) - Number(!!a.label.sexe)));
  /** Six univers, Homme / Femme / Unisexe d'abord, chacun avec un produit différent si possible. */
  readonly tiles = computed(() => {
    const used = new Set<number | undefined>();
    return this.byLabel().slice(0, 6).map(({ label, products }) => {
      const product = products.find(p => !used.has(p.id)) ?? products[0];
      used.add(product.id);
      return { label, product };
    });
  });
  readonly sections = computed(() => this.byLabel().filter(x => x.label.sexe).map(x => ({ ...x, products: x.products.slice(0, 8) })));

  go(step: number) { this.index.update(i => (i + step + this.slides().length) % this.slides().length); }

  constructor() {
    effect(() => this.seo.set(this.i18n.t('brand') + ' – ' + this.i18n.t('tagline'), this.i18n.t('home.subtitle'), {
      '@context': 'https://schema.org', '@type': 'Store', name: 'Galerie des Parfums – رواق العطور', logo: location.origin + '/logo.png',
      paymentAccepted: 'Cash', areaServed: 'MA', currenciesAccepted: 'MAD',
    }));
  }
}
