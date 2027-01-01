import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { Product } from '../core/models';
import { ProductImageComponent } from './product-image.component';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, ProductImageComponent, TranslatePipe],
  template: `
    <article>
      <a [routerLink]="['/parfum', product().slug]">
        <div class="img">
          <app-product-image [product]="product()" />
          @if (percent() > 0) { <span class="badge">-{{ percent() }}%</span> }
          @if (product().stock === 0 && !product().decants?.length) { <span class="badge out">{{ 'product.outOfStock' | t }}</span> }
        </div>
        <h3>{{ i18n.pick(product(), 'name') }}@if (product().maison) { – {{ product().maison?.name }} }</h3>
      </a>
      <div class="price">
        @if (product().oldPrice) { <s>{{ product().oldPrice }} {{ 'currency' | t }}</s> }
        <strong>{{ product().price }} {{ 'currency' | t }}</strong>
      </div>
      @if (product().decants?.length || product().stock === 0) {
        <a class="action" [routerLink]="['/parfum', product().slug]">{{ (product().decants?.length ? 'product.choose' : 'home.more') | t }}</a>
      } @else {
        <button type="button" class="action" (click)="add()">{{ (added() ? 'product.added' : 'product.add') | t }}</button>
      }
    </article>
  `,
  styles: [`
    a { color: inherit; text-decoration: none; }
    .img { position: relative; overflow: hidden; margin-bottom: .8rem; }
    .img app-product-image { transition: scale .4s; }
    article:hover .img app-product-image { scale: 1.05; }
    .badge { position: absolute; top: .5rem; inset-inline-start: .5rem; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center;
             background: var(--accent); color: #fff; font-size: .85rem; font-weight: 600; }
    .badge.out { inset-inline: auto .5rem; width: auto; height: auto; border-radius: 0; padding: .35rem .6rem; background: #fff; color: var(--ink); font-size: .7rem; text-transform: uppercase; }
    h3 { font-size: .95rem; font-weight: 400; line-height: 1.35; margin: 0 0 .35rem; }
    a:hover h3 { color: var(--accent); }
    .price { display: flex; flex-wrap: wrap; gap: .4rem; font-size: .95rem; }
    .price s { color: var(--muted); }
    .price strong { color: var(--accent); font-weight: 600; }
    .action { display: inline-block; background: none; border: 0; padding: .4rem 0; font-size: .85rem; font-weight: 600; color: var(--ink); }
    .action:hover { color: var(--accent); }
    @media (hover: hover) and (min-width: 1081px) {
      .action { opacity: 0; transition: opacity .2s; }
      article:hover .action, .action:focus-visible { opacity: 1; }
    }
  `],
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly i18n = inject(I18nService);
  private cart = inject(CartService);
  readonly added = signal(false);
  readonly percent = computed(() => {
    const { price, oldPrice } = this.product();
    return oldPrice && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0;
  });

  add() {
    this.cart.add(this.product());
    this.added.set(true);
    setTimeout(() => this.added.set(false), 2000);
  }
}
