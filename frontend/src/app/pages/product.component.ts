import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { CartService, unitPrice } from '../core/cart.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { Product } from '../core/models';
import { SeoService } from '../core/seo.service';
import { ProductImageComponent } from '../shared/product-image.component';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ProductImageComponent],
  template: `
    <div class="container">
      @if (product(); as p) {
        @if (p === 'missing') {
          <h1>{{ 'product.notFound' | t }}</h1>
          <a routerLink="/boutique" class="btn">{{ 'cart.continue' | t }}</a>
        } @else {
          <nav class="crumbs" aria-label="breadcrumb">
            <a routerLink="/boutique">{{ 'nav.shop' | t }}</a> › {{ i18n.pick(p, 'name') }}
          </nav>
          <div class="layout">
            <app-product-image [product]="p" />
            <div>
              <div class="brand">@if (p.maison) { <a [routerLink]="['/boutique']" [queryParams]="{ maison: p.maison.slug }">{{ p.maison.name }}</a> }</div>
              <h1>{{ i18n.pick(p, 'name') }}</h1>
              @if (p.volumeMl) { <div class="muted">{{ p.volumeMl }} ml</div> }
              <div class="labels">
                @for (l of p.labels; track l.id) {
                  <a routerLink="/boutique" [queryParams]="{ labels: l.slug }">{{ i18n.pick(l, 'name') }}</a>
                }
              </div>
              <div class="price">
                <strong>{{ price() }} {{ 'currency' | t }}</strong>
                @if (p.oldPrice && !decantMl()) { <s>{{ p.oldPrice }} {{ 'currency' | t }}</s> }
              </div>
              <p class="desc">{{ i18n.pick(p, 'description') }}</p>

              @if (p.decants?.length) {
                <div class="formats" role="group" [attr.aria-label]="'product.format' | t">
                  <button type="button" [class.on]="!decantMl()" [attr.aria-pressed]="!decantMl()" [disabled]="p.stock === 0" (click)="choose(undefined)">
                    {{ 'product.bottle' | t }}@if (p.volumeMl) { {{ p.volumeMl }} ml }<small>{{ (p.stock === 0 ? 'product.outOfStock' : '') | t }}@if (p.stock > 0) { {{ p.price }} {{ 'currency' | t }} }</small>
                  </button>
                  @for (d of p.decants; track d.volumeMl) {
                    <button type="button" [class.on]="decantMl() === d.volumeMl" [attr.aria-pressed]="decantMl() === d.volumeMl" (click)="choose(d.volumeMl)">
                      {{ 'product.decant' | t }} {{ d.volumeMl }} ml<small>{{ d.price }} {{ 'currency' | t }}</small>
                    </button>
                  }
                </div>
              }

              @if (p.stock > 0 || decantMl()) {
                <div class="buy">
                  <label>{{ 'product.quantity' | t }}
                    <select [value]="qty()" (change)="qty.set(+$any($event.target).value)">
                      @for (n of qtyOptions(); track n) { <option [value]="n">{{ n }}</option> }
                    </select>
                  </label>
                  <button class="btn" (click)="add(p)">{{ (added() ? 'product.added' : 'product.add') | t }}</button>
                </div>
              } @else {
                <p class="out">{{ 'product.outOfStock' | t }}</p>
              }

              @if (p.topNotes || p.heartNotes || p.baseNotes) {
                <h2>{{ 'product.notes' | t }}</h2>
                <dl class="notes">
                  @if (p.topNotes) { <dt>{{ 'product.top' | t }}</dt><dd>{{ p.topNotes }}</dd> }
                  @if (p.heartNotes) { <dt>{{ 'product.heart' | t }}</dt><dd>{{ p.heartNotes }}</dd> }
                  @if (p.baseNotes) { <dt>{{ 'product.base' | t }}</dt><dd>{{ p.baseNotes }}</dd> }
                </dl>
              }

              @if (whatsappLink(); as link) {
                <p><a [href]="link" target="_blank" rel="noopener">💬 {{ 'product.askWhatsapp' | t }}</a></p>
              }
            </div>
          </div>
        }
      } @else {
        <p>{{ 'loading' | t }}</p>
      }
    </div>
  `,
  styles: [`
    .crumbs { font-size: .85rem; color: var(--muted); margin-bottom: 1rem; }
    .crumbs a { color: inherit; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 3rem; align-items: start; }
    @media (max-width: 760px) { .layout { grid-template-columns: 1fr; gap: 1.5rem; } }
    .brand { text-transform: uppercase; letter-spacing: .1em; font-size: .8rem; color: var(--muted); }
    .brand a { color: inherit; }
    .labels { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .6rem; }
    .labels a { font-size: .8rem; padding: .25rem .7rem; border-radius: 99px; background: var(--soft); color: inherit; text-decoration: none; }
    h1 { margin: .2rem 0 .4rem; }
    .price { font-size: 1.4rem; margin: 1rem 0; display: flex; gap: .8rem; align-items: baseline; }
    .price s { font-size: 1rem; color: var(--muted); }
    .desc { line-height: 1.7; }
    .buy { display: flex; gap: 1rem; align-items: end; margin: 1.5rem 0; flex-wrap: wrap; }
    .buy label { display: flex; flex-direction: column; font-size: .85rem; gap: .3rem; }
    .formats { display: flex; flex-wrap: wrap; gap: .6rem; }
    .formats button { background: #fff; color: inherit; border: 1px solid var(--line); border-radius: 10px; padding: .6rem 1rem; text-align: start; }
    .formats button.on { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
    .formats button:disabled { opacity: .5; cursor: not-allowed; }
    .formats small { display: block; color: var(--muted); }
    .out { color: #a33; font-weight: 600; }
    .notes { display: grid; grid-template-columns: max-content 1fr; gap: .5rem 1.5rem; }
    .notes dt { font-weight: 600; }
    .notes dd { margin: 0; color: var(--muted); }
  `],
})
export class ProductComponent {
  private api = inject(ApiService);
  private cart = inject(CartService);
  private route = inject(ActivatedRoute);
  readonly i18n = inject(I18nService);
  private seo = inject(SeoService);

  readonly qty = signal(1);
  /** Format choisi : undefined = pas encore de choix, null = flacon, sinon capacité de la décante. */
  private chosen = signal<number | null | undefined>(undefined);
  readonly product = toSignal(this.route.paramMap.pipe(
    map(m => m.get('slug')!),
    tap(() => { this.chosen.set(undefined); this.qty.set(1); }),
    switchMap(slug => this.api.product(slug).pipe(catchError(() => of('missing' as const)))),
  ));
  private info = toSignal(this.api.shopInfo());
  /** Capacité de la décante affichée ; sans flacon en stock, la première décante est proposée. */
  readonly decantMl = computed(() => {
    const p = this.product(), c = this.chosen();
    if (!p || p === 'missing') return undefined;
    return c === undefined ? (p.stock === 0 ? p.decants?.[0]?.volumeMl : undefined) : c ?? undefined;
  });
  readonly price = computed(() => {
    const p = this.product(), ml = this.decantMl();
    if (!p || p === 'missing') return 0;
    return ml ? unitPrice({ product: p, quantity: 1, decantMl: ml }) : p.price;
  });
  readonly added = signal(false);
  readonly qtyOptions = computed(() => {
    const p = this.product();
    const max = p && p !== 'missing' ? (this.decantMl() ? 10 : Math.min(p.stock, 10)) : 1;
    return Array.from({ length: max }, (_, i) => i + 1);
  });
  readonly whatsappLink = computed(() => {
    const p = this.product(), s = this.info();
    if (!p || p === 'missing' || !s) return null;
    const text = `${this.i18n.t('product.askWhatsapp')} ${this.i18n.pick(p, 'name')}`;
    return `https://wa.me/${s.whatsappNumber}?text=${encodeURIComponent(text)}`;
  });

  constructor() {
    effect(() => {
      const p = this.product();
      if (!p || p === 'missing') return;
      const name = this.i18n.pick(p, 'name');
      this.seo.set(name, this.i18n.pick(p, 'description'), {
        '@context': 'https://schema.org', '@type': 'Product', name, brand: p.maison ? { '@type': 'Brand', name: p.maison.name } : undefined,
        description: this.i18n.pick(p, 'description'), sku: p.slug,
        offers: {
          '@type': 'Offer', priceCurrency: 'MAD', price: p.price,
          availability: p.stock > 0 || p.decants?.length ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        },
      });
    }, { allowSignalWrites: true });
  }

  choose(ml: number | undefined) { this.chosen.set(ml ?? null); this.qty.set(1); }

  add(p: Product) {
    this.cart.add(p, this.qty(), this.decantMl());
    this.added.set(true);
    setTimeout(() => this.added.set(false), 2000);
  }
}
