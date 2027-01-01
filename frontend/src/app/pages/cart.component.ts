import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CartService, grouped, lineKey, unitPrice } from '../core/cart.service';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { SeoService } from '../core/seo.service';
import { ProductImageComponent } from '../shared/product-image.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ProductImageComponent],
  template: `
    <div class="container narrow">
      <h1>{{ 'cart.title' | t }}</h1>
      @if (cart.lines().length === 0) {
        <p>{{ 'cart.empty' | t }}</p>
        <a routerLink="/boutique" class="btn">{{ 'cart.continue' | t }}</a>
      } @else {
        <ul class="lines">
          @for (l of cart.lines(); track key(l)) {
            <li>
              <app-product-image [product]="l.pack ? l.perfumes[0] : l.product" class="thumb" />
              <div class="info">
                @if (l.pack) {
                  <a [routerLink]="['/generic', l.pack.id]">{{ 'generic.nav' | t }} – {{ i18n.packName(l.pack.perfumeCount, l.pack.volumeMl) }}</a>
                  <ul class="perfumes muted">
                    @for (g of grouped(l.perfumes); track g.product.id) { <li>{{ g.quantity }} × {{ i18n.pick(g.product, 'name') }}@if (g.product.maison) { – {{ g.product.maison.name }} } · {{ i18n.sexe(g.product.labels) }}</li> }
                  </ul>
                } @else {
                  <a [routerLink]="['/parfum', l.product.slug]">{{ i18n.pick(l.product, 'name') }}</a>
                  @if (l.decantMl) { <div class="muted">{{ 'product.decant' | t }} {{ l.decantMl }} ml</div> }
                }
                <div class="muted">{{ price(l) }} {{ 'currency' | t }}</div>
              </div>
              <div class="qty">
                <button class="ghost" (click)="cart.setQuantity(l, l.quantity - 1)" aria-label="-">−</button>
                <span>{{ l.quantity }}</span>
                <button class="ghost" (click)="cart.setQuantity(l, l.quantity + 1)" aria-label="+">+</button>
              </div>
              <strong>{{ price(l) * l.quantity }} {{ 'currency' | t }}</strong>
              <button class="link" (click)="cart.remove(l)">{{ 'cart.remove' | t }}</button>
            </li>
          }
        </ul>
        <div class="summary">
          <div class="row"><span>{{ 'cart.subtotal' | t }}</span><strong>{{ cart.subtotal() }} {{ 'currency' | t }}</strong></div>
          @if (sampleLeft() > 0) {
            <p class="hint">🎁 {{ 'cart.sampleLeft' | t: { left: sampleLeft() } }}</p>
          } @else if (info()) {
            <p class="hint ok">🎁 {{ 'cart.sampleOk' | t }}</p>
          }
          <a routerLink="/commande" class="btn block">{{ 'cart.checkout' | t }}</a>
        </div>
      }
    </div>
  `,
  styles: [`
    .lines { list-style: none; padding: 0; margin: 0 0 2rem; }
    .lines li { display: grid; grid-template-columns: 70px 1fr auto auto auto; gap: 1rem; align-items: center;
                padding: 1rem 0; border-bottom: 1px solid var(--line); }
    @media (max-width: 600px) { .lines li { grid-template-columns: 60px 1fr auto; } }
    .thumb { width: 70px; }
    .info a { color: inherit; font-weight: 600; text-decoration: none; }
    .lines .perfumes { list-style: none; padding: 0; margin: .2rem 0; font-size: .9rem; }
    .lines .perfumes li { display: list-item; padding: 0; border: 0; }
    .qty { display: flex; align-items: center; gap: .5rem; }
    .qty button { width: 32px; height: 32px; padding: 0; }
    .summary { background: #fff; border: 1px solid var(--line); border-radius: 0; padding: 1.5rem; }
    .row { display: flex; justify-content: space-between; margin-bottom: 1rem; }
    .hint { font-size: .9rem; color: var(--muted); }
    .hint.ok { color: #2f7a3f; }
  `],
})
export class CartComponent {
  readonly cart = inject(CartService);
  readonly key = lineKey;
  readonly price = unitPrice;
  readonly grouped = grouped;
  readonly i18n = inject(I18nService);
  private seo = inject(SeoService);
  readonly info = toSignal(inject(ApiService).shopInfo());
  readonly sampleLeft = computed(() => {
    const s = this.info();
    return s ? Math.max(0, s.freeSampleThreshold - this.cart.subtotal()) : 0;
  });
  constructor() { effect(() => this.seo.set(this.i18n.t('cart.title'), this.i18n.t('cart.title'))); }
}
