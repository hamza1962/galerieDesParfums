import { Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../core/i18n.service';
import { Product } from '../core/models';

/** Photo du produit, ou un flacon dessiné aux couleurs du parfum s'il n'y a pas encore de photo. */
@Component({
  selector: 'app-product-image',
  standalone: true,
  template: `
    @if (product().imageUrl) {
      <img [src]="product().imageUrl" [alt]="alt()" loading="lazy" />
    } @else {
      <svg viewBox="0 0 200 240" role="img" [attr.aria-label]="alt()">
        <rect width="200" height="240" fill="#f5ebf8" />
        <rect x="82" y="30" width="36" height="26" rx="4" [attr.fill]="color()" opacity=".85" />
        <rect x="90" y="56" width="20" height="14" fill="#d9bfe2" />
        <rect x="50" y="70" width="100" height="140" rx="18" [attr.fill]="color()" opacity=".9" />
        <rect x="62" y="82" width="20" height="110" rx="10" fill="#fff" opacity=".25" />
        <rect x="70" y="128" width="60" height="34" rx="3" fill="#fffaf2" opacity=".92" />
        <text x="100" y="151" text-anchor="middle" font-family="Amiri, serif" font-size="15" fill="#5a0670">رواق</text>
      </svg>
    }
  `,
  styles: [`
    :host { display: block; aspect-ratio: 5 / 6; overflow: hidden; border-radius: 12px; background: #f5ebf8; }
    img, svg { width: 100%; height: 100%; object-fit: cover; display: block; }
  `],
})
export class ProductImageComponent {
  readonly product = input.required<Product>();
  private i18n = inject(I18nService);
  readonly color = computed(() => this.product().accentColor || '#8e0aa6');
  readonly alt = computed(() => {
    const p = this.product();
    return `${this.i18n.pick(p, 'name')}${p.maison ? ' – ' + p.maison.name : ''}${p.volumeMl ? ' ' + p.volumeMl + ' ml' : ''}`;
  });
}
