import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { Maison, Product } from '../core/models';
import { ProductImageComponent } from './product-image.component';

/** Carte d'une maison : un de ses parfums, son nom, son pays et le nombre de parfums en boutique. */
@Component({
  selector: 'app-maison-card',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ProductImageComponent],
  template: `
    <a [routerLink]="['/maisons', maison().slug]">
      <div class="img" aria-hidden="true">
        @if (product(); as p) { <app-product-image [product]="p" /> }
      </div>
      <strong>{{ maison().name }}</strong>
      @if (maison().country) { <span class="country">{{ i18n.country(maison().country!) }}</span> }
      <span class="count">{{ (maison().productCount === 1 ? 'maisons.one' : 'maisons.count') | t: { n: maison().productCount ?? 0 } }}</span>
    </a>
  `,
  styles: [`
    :host { display: block; }
    a { display: flex; flex-direction: column; align-items: center; height: 100%; padding: 1.4rem 1rem 1.5rem; background: var(--soft);
        border-bottom: 2px solid transparent; color: var(--ink); text-align: center; text-decoration: none; transition: border-color .2s; }
    a:hover, a:focus-visible { border-color: var(--accent); }
    .img { width: 130px; aspect-ratio: 5 / 6; margin-bottom: 1rem; overflow: hidden; }
    app-product-image { width: 100%; background: transparent; transition: scale .4s; }
    a:hover app-product-image { scale: 1.06; }
    strong { font-size: 1.25rem; font-weight: 400; line-height: 1.25; }
    .country { color: var(--muted); font-size: .88rem; margin-top: .25rem; }
    .count { margin-top: auto; padding-top: .7rem; color: var(--accent); font-size: .85rem; font-weight: 600; }
    @media (max-width: 700px) { a { padding: 1rem .6rem 1.1rem; } .img { width: 92px; } strong { font-size: 1.05rem; } }
  `],
})
export class MaisonCardComponent {
  readonly maison = input.required<Maison>();
  /** Parfum qui illustre la maison. */
  readonly product = input<Product>();
  readonly i18n = inject(I18nService);
}

/** Un parfum par maison (slug → parfum), avec photo de préférence. */
export function productByMaison(products: Product[]): Map<string, Product> {
  const out = new Map<string, Product>();
  for (const p of products) {
    const slug = p.maison?.slug;
    if (slug && (!out.has(slug) || (p.imageUrl && !out.get(slug)!.imageUrl))) out.set(slug, p);
  }
  return out;
}
