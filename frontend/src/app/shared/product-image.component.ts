import { Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../core/i18n.service';
import { Product } from '../core/models';

/** Formes de flacons génériques : bouchon, col et corps. La dernière est une boîte (bakhour). */
const SHAPES = [
  { gold: false, cap: 'M80 22h40v32h-40z', neck: 'M86 54h28v12h-28z', body: 'M54 66h92q8 0 8 8v136q0 8-8 8h-92q-8 0-8-8v-136q0-8 8-8z' },
  { gold: true, cap: 'M84 28a16 16 0 0 1 32 0v26h-32z', neck: 'M88 54h24v12h-24z', body: 'M88 66h24q42 10 42 60v78q0 14-14 14h-80q-14 0-14-14v-78q0-50 42-60z' },
  { gold: false, cap: 'M74 34h52v26h-52z', neck: 'M82 60h36v10h-36z', body: 'M66 70h68l20 20v108l-20 20h-68l-20-20v-108z' },
  { gold: true, cap: 'M100 14l18 20-10 22h-16l-10-22z', neck: 'M88 56h24v12h-24z', body: 'M78 68h44q34 16 36 82 0 68-26 68h-64q-26 0-26-68 2-66 36-82z' },
  { gold: true, cap: 'M76 26h48v34h-48z', neck: 'M84 60h32v8h-32z', body: 'M52 68h96q4 0 4 4l-6 142q0 4-4 4h-84q-4 0-4-4l-6-142q0-4 4-4z' },
];
const BOX = { gold: true, cap: 'M92 62a8 8 0 0 1 16 0v8h-16z', neck: 'M38 70h124v26h-124z', body: 'M44 96h112v114q0 8-8 8h-96q-8 0-8-8z' };
let count = 0;

/** Photo du produit, ou un flacon dessiné aux couleurs du parfum s'il n'y a pas encore de photo. */
@Component({
  selector: 'app-product-image',
  standalone: true,
  template: `
    @if (product().imageUrl) {
      <img [src]="product().imageUrl" [alt]="alt()" loading="lazy" />
    } @else {
      <svg viewBox="0 0 200 240" role="img" [attr.aria-label]="alt()">
        <defs>
          <linearGradient [attr.id]="id + 'v'" x1="0" x2="1">
            <stop offset="0" stop-color="#000" stop-opacity=".32" /><stop offset=".14" stop-color="#fff" stop-opacity=".38" />
            <stop offset=".34" stop-color="#fff" stop-opacity=".04" /><stop offset=".8" stop-color="#000" stop-opacity=".06" />
            <stop offset=".93" stop-color="#fff" stop-opacity=".25" /><stop offset="1" stop-color="#000" stop-opacity=".3" />
          </linearGradient>
          <linearGradient [attr.id]="id + 'h'" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#fff" stop-opacity=".45" /><stop offset=".35" stop-color="#fff" stop-opacity=".08" />
            <stop offset="1" stop-color="#000" stop-opacity=".28" />
          </linearGradient>
          <linearGradient [attr.id]="id + 'm'" x1="0" x2="1">
            <stop offset="0" stop-color="#8d6b2f" /><stop offset=".25" stop-color="#f6e3ad" /><stop offset=".55" stop-color="#c79d4f" />
            <stop offset=".85" stop-color="#efd794" /><stop offset="1" stop-color="#7d5c25" />
          </linearGradient>
          <linearGradient [attr.id]="id + 'c'" x1="0" x2="1">
            <stop offset="0" stop-color="#17101a" /><stop offset=".22" stop-color="#6f6474" /><stop offset=".45" stop-color="#2a2030" />
            <stop offset="1" stop-color="#120b15" />
          </linearGradient>
          <radialGradient [attr.id]="id + 's'"><stop offset="0" stop-color="#2e0b3a" stop-opacity=".35" /><stop offset="1" stop-color="#2e0b3a" stop-opacity="0" /></radialGradient>
        </defs>
        <ellipse cx="100" cy="219" rx="78" ry="9" [attr.fill]="url('s')" />
        <path [attr.d]="shape().cap" [attr.fill]="url(shape().gold ? 'm' : 'c')" />
        <path [attr.d]="shape().neck" [attr.fill]="url('m')" />
        <path [attr.d]="shape().body" [attr.fill]="color()" />
        <path [attr.d]="shape().body" [attr.fill]="url('h')" />
        <path [attr.d]="shape().body" [attr.fill]="url('v')" />
        <rect x="62" y="122" width="76" height="60" rx="1.5" fill="#fffdf8" />
        <rect x="64.5" y="124.5" width="71" height="55" fill="none" stroke="#c79d4f" stroke-width=".8" />
        @for (line of lines(); track $index) {
          <text x="100" [attr.y]="nameY() + $index * 11" text-anchor="middle" font-family="'Josefin Sans', sans-serif" [attr.font-size]="size()" font-weight="600" fill="#2e0b3a">{{ line }}</text>
        }
        <text x="100" y="173" text-anchor="middle" font-family="'Josefin Sans', sans-serif" font-size="5.2" letter-spacing=".5" fill="#8a6720">{{ maison() }}</text>
      </svg>
    }
  `,
  styles: [`
    :host { display: block; aspect-ratio: 5 / 6; overflow: hidden; background: var(--soft); }
    img, svg { width: 100%; height: 100%; object-fit: contain; display: block; }
    img { mix-blend-mode: multiply; } /* le fond blanc des photos se fond dans la page */
  `],
})
export class ProductImageComponent {
  readonly product = input.required<Product>();
  private i18n = inject(I18nService);
  readonly color = computed(() => this.product().accentColor || '#8e0aa6');
  readonly id = 'flacon' + count++;
  readonly shape = computed(() => {
    const p = this.product();
    return p.labels?.some(l => l.slug === 'bakhour') ? BOX : SHAPES[(p.id ?? 0) % SHAPES.length];
  });
  /** Nom sur l'étiquette, sans la concentration ni le poids, coupé en trois lignes au plus. */
  readonly lines = computed(() => {
    const words = this.product().nameFr.replace(/ Eau de (Parfum|Toilette)| \d+ g$/g, '').split(' ');
    const out: string[] = [];
    for (const w of words) {
      const last = out[out.length - 1];
      if (last && (last + ' ' + w).length <= 11) out[out.length - 1] = last + ' ' + w;
      else out.push(w);
    }
    return out.slice(0, 3);
  });
  readonly size = computed(() => Math.min(this.lines().length > 1 ? 10.5 : 14, 98 / Math.max(...this.lines().map(l => l.length))));
  readonly nameY = computed(() => 153 - this.lines().length * 5.5 + 3);
  readonly maison = computed(() => (this.product().maison?.name ?? 'Galerie des Parfums').toUpperCase());
  url(part: string) { return `url(#${this.id}${part})`; }
  readonly alt = computed(() => {
    const p = this.product();
    return `${this.i18n.pick(p, 'name')}${p.maison ? ' – ' + p.maison.name : ''}${p.volumeMl ? ' ' + p.volumeMl + ' ml' : ''}`;
  });
}
