import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { Product } from '../core/models';
import { ProductImageComponent } from './product-image.component';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, ProductImageComponent, TranslatePipe],
  template: `
    <a class="card" [routerLink]="['/parfum', product().slug]">
      <div class="img">
        <app-product-image [product]="product()" />
        @if (product().oldPrice) { <span class="badge">{{ 'product.promo' | t }}</span> }
        @if (product().stock === 0 && !product().decants?.length) { <span class="badge out">{{ 'product.outOfStock' | t }}</span> }
      </div>
      <div class="brand">{{ product().maison?.name }}</div>
      <h3>{{ i18n.pick(product(), 'name') }}</h3>
      <div class="meta">{{ i18n.labelNames(product().labels) }}@if (product().volumeMl) { · {{ product().volumeMl }} ml }</div>
      <div class="price">
        <strong>{{ product().price }} {{ 'currency' | t }}</strong>
        @if (product().oldPrice) { <s>{{ product().oldPrice }} {{ 'currency' | t }}</s> }
      </div>
    </a>
  `,
  styles: [`
    .card { display: block; color: inherit; text-decoration: none; }
    .img { position: relative; margin-bottom: .6rem; transition: transform .2s; }
    .card:hover .img { transform: translateY(-3px); }
    .badge { position: absolute; top: .6rem; inset-inline-start: .6rem; background: var(--accent); color: #fff;
             font-size: .75rem; padding: .2rem .55rem; border-radius: 99px; }
    .badge.out { background: #555; inset-inline-start: auto; inset-inline-end: .6rem; }
    .brand { font-size: .75rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
    h3 { font-size: 1.05rem; margin: .15rem 0; font-family: var(--serif); font-weight: 500; }
    .meta { font-size: .85rem; color: var(--muted); }
    .price { margin-top: .3rem; display: flex; gap: .5rem; align-items: baseline; }
    s { color: var(--muted); font-size: .85rem; }
  `],
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly i18n = inject(I18nService);
}
