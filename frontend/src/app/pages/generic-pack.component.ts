import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { CartService, grouped } from '../core/cart.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { Maison, Product } from '../core/models';
import { SeoService } from '../core/seo.service';
import { ProductImageComponent } from '../shared/product-image.component';

const PAGE = 48;

/** Composition d'un pack Generic : la marque sert de filtre, et le nombre de parfums est celui du pack. */
@Component({
  selector: 'app-generic-pack',
  standalone: true,
  imports: [RouterLink, TranslatePipe, ProductImageComponent],
  template: `
    <div class="container page">
      <div class="crumbs"><a routerLink="/">{{ 'nav.home' | t }}</a> / <a routerLink="/generic">{{ 'generic.nav' | t }}</a>@if (pack(); as p) { / <span>{{ i18n.packName(p.perfumeCount, p.volumeMl) }}</span> }</div>
      @if (pack(); as p) {
        <h1 class="title">{{ i18n.packName(p.perfumeCount, p.volumeMl) }}</h1>
        <p class="muted">{{ 'generic.help' | t }}</p>
        <div class="layout">
          <div>
            <div class="filters">
              <label>{{ 'generic.brand' | t }}
                <select (change)="brand.set($any($event.target).value); reset()">
                  <option value="">{{ 'generic.allBrands' | t }}</option>
                  @for (b of brands(); track b.maison.id) { <option [value]="b.maison.id" [selected]="brand() === '' + b.maison.id">{{ b.maison.name }} ({{ b.count }})</option> }
                </select>
              </label>
              <label>{{ 'generic.sexe' | t }}
                <select (change)="sexe.set($any($event.target).value); reset()">
                  <option value="">{{ 'shop.all' | t }}</option>
                  @for (s of sexes(); track s.id) { <option [value]="s.slug" [selected]="sexe() === s.slug">{{ i18n.pick(s, 'name') }}</option> }
                </select>
              </label>
              <input type="search" [value]="q()" (input)="q.set($any($event.target).value); reset()" [placeholder]="'shop.search' | t" [attr.aria-label]="'shop.search' | t" />
            </div>
            <div class="perfumes">
              @for (x of visible(); track x.id) {
                <article [class.on]="count(x)">
                  <app-product-image [product]="x" />
                  <h3>{{ i18n.pick(x, 'name') }}</h3>
                  <div class="muted">{{ x.maison?.name }} · {{ i18n.sexe(x.labels) }}</div>
                  <div class="qty">
                    <button type="button" class="ghost" [disabled]="!count(x)" (click)="remove(x)" [attr.aria-label]="'generic.remove' | t: { name: i18n.pick(x, 'name') }">−</button>
                    <span>{{ count(x) }}</span>
                    <button type="button" class="ghost" [disabled]="left() === 0" (click)="add(x)" [attr.aria-label]="'generic.add' | t: { name: i18n.pick(x, 'name') }">+</button>
                  </div>
                </article>
              } @empty { <p>{{ (!perfumes() ? 'loading' : perfumes()!.length ? 'shop.empty' : 'generic.noPerfumes') | t }}</p> }
            </div>
            @if (shown().length > limit()) { <button type="button" class="ghost more" (click)="more()">{{ 'generic.more' | t: { n: shown().length - limit() } }}</button> }
          </div>
          <aside>
            <h2>{{ 'generic.yourPack' | t }}</h2>
            <div class="progress" aria-live="polite">{{ 'generic.progress' | t: { n: chosen().length, total: p.perfumeCount } }}</div>
            <ul>
              @for (g of groups(); track g.product.id) {
                <li><span>{{ g.quantity }} × {{ i18n.pick(g.product, 'name') }} <small class="muted">{{ i18n.sexe(g.product.labels) }}</small></span>
                  <button type="button" class="link" (click)="remove(g.product)" [attr.aria-label]="'generic.remove' | t: { name: i18n.pick(g.product, 'name') }">✕</button></li>
              } @empty { <li class="muted">{{ 'generic.none' | t }}</li> }
            </ul>
            <div class="buy">
              <strong class="price">{{ p.price }} {{ 'currency' | t }}</strong>
              <button type="button" class="btn" [disabled]="left() > 0" (click)="addToCart()">{{ left() > 0 ? ('generic.left' | t: { n: left() }) : ('product.add' | t) }}</button>
            </div>
          </aside>
        </div>
      } @else if (!packs()) {
        <p>{{ 'loading' | t }}</p>
      } @else {
        <p>{{ 'generic.notFound' | t }}</p>
        <a routerLink="/generic" class="btn">{{ 'generic.allPacks' | t }}</a>
      }
    </div>
  `,
  styles: [`
    .page { padding-top: 1.6rem; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 2rem; align-items: start; margin-top: 1.5rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 1rem; align-items: end; margin-bottom: 1.5rem; }
    .filters label { display: flex; flex-direction: column; gap: .3rem; font-size: .9rem; font-weight: 600; }
    .filters input { flex: 1; min-width: 220px; }
    .perfumes { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 1rem; }
    article { display: flex; flex-direction: column; border: 1px solid var(--line); padding: .7rem; text-align: center; }
    article.on { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
    .more { display: block; margin: 1.5rem auto 0; padding: .8rem 1.8rem; }
    h3 { font-size: .95rem; line-height: 1.3; margin: .7rem 0 .2rem; }
    article .muted { font-size: .85rem; margin-bottom: .7rem; }
    .qty { display: flex; justify-content: center; align-items: center; gap: .8rem; margin-top: auto; }
    .qty button { width: 38px; height: 38px; padding: 0; }
    button:disabled { opacity: .4; cursor: not-allowed; }
    aside { position: sticky; top: 100px; border: 1px solid var(--line); background: #fff; padding: 1.25rem; }
    aside h2 { margin: 0 0 .4rem; font-size: 1.2rem; }
    .progress { font-weight: 600; }
    ul { list-style: none; padding: 0; margin: .8rem 0; max-height: 40vh; overflow-y: auto; }
    li { display: flex; justify-content: space-between; align-items: center; gap: .5rem; padding: .3rem 0; border-bottom: 1px solid var(--line); font-size: .92rem; }
    li .link { text-decoration: none; }
    .buy { display: flex; flex-direction: column; gap: .8rem; }
    .price { color: var(--accent); font-size: 1.4rem; font-weight: 600; }
    @media (max-width: 1080px) { aside { top: 88px; } }
    /* Mobile : le récapitulatif reste visible en bas, au-dessus de la barre de navigation. */
    @media (max-width: 800px) {
      .layout { grid-template-columns: minmax(0, 1fr); }
      .perfumes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      aside { top: auto; bottom: 62px; z-index: 5; padding: .8rem 1rem; box-shadow: 0 -4px 12px rgba(46, 11, 58, .1); }
      aside h2 { display: none; }
      ul { max-height: 16vh; margin: .4rem 0; }
      .buy { flex-direction: row; align-items: center; padding-inline-end: 4rem; } /* place du bouton WhatsApp */
      .buy .btn { flex: 1; padding: .8rem; }
      .price { font-size: 1.15rem; white-space: nowrap; }
    }
  `],
})
export class GenericPackComponent {
  private api = inject(ApiService);
  private cart = inject(CartService);
  private router = inject(Router);
  private seo = inject(SeoService);
  readonly i18n = inject(I18nService);
  private id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly packs = toSignal(this.api.genericPacks());
  readonly perfumes = toSignal(this.api.genericPerfumes());
  readonly pack = computed(() => this.packs()?.find(p => p.id === this.id));

  /** Marques des parfums disponibles, par ordre alphabétique. */
  readonly brands = computed(() => {
    const byId = new Map<number, { maison: Maison; count: number }>();
    for (const { maison } of this.perfumes() ?? []) {
      if (!maison) continue;
      const b = byId.get(maison.id!);
      if (b) b.count++; else byId.set(maison.id!, { maison, count: 1 });
    }
    return [...byId.values()].sort((a, b) => a.maison.name.localeCompare(b.maison.name));
  });
  readonly brand = signal('');
  readonly q = signal('');
  /** Slug du sexe choisi ; vide pour tout afficher. */
  readonly sexe = signal('');
  readonly sexes = computed(() => [...new Map((this.perfumes() ?? []).flatMap(p => p.labels.filter(l => l.sexe)).map(l => [l.slug, l])).values()]
    .sort((a, b) => a.sortOrder - b.sortOrder));
  readonly shown = computed(() => {
    const q = this.q().trim().toLowerCase(), brand = this.brand(), sexe = this.sexe();
    return (this.perfumes() ?? []).filter(p => (!brand || String(p.maison?.id) === brand)
      && (!sexe || p.labels.some(l => l.slug === sexe))
      && (!q || [p.nameFr, p.nameAr, p.maison?.name ?? ''].some(s => s.toLowerCase().includes(q))));
  });

  /** La liste peut dépasser 600 parfums : ils s'affichent par tranches. */
  readonly limit = signal(PAGE);
  readonly visible = computed(() => this.shown().slice(0, this.limit()));
  more() { this.limit.update(n => n + PAGE); }
  reset() { this.limit.set(PAGE); }

  /** Parfums choisis ; un parfum pris deux fois y est deux fois. */
  readonly chosen = signal<Product[]>([]);
  readonly groups = computed(() => grouped(this.chosen()));
  readonly left = computed(() => (this.pack()?.perfumeCount ?? 0) - this.chosen().length);

  constructor() {
    effect(() => {
      const p = this.pack();
      this.seo.set(p ? this.i18n.packName(p.perfumeCount, p.volumeMl) : this.i18n.t('generic.title'), this.i18n.t('generic.intro'));
    });
  }

  count(p: Product) { return this.chosen().filter(x => x.id === p.id).length; }
  add(p: Product) { if (this.left() > 0) this.chosen.update(l => [...l, p]); }
  remove(p: Product) {
    this.chosen.update(l => {
      const i = l.findIndex(x => x.id === p.id);
      return i < 0 ? l : l.filter((_, j) => j !== i);
    });
  }

  addToCart() {
    const pack = this.pack();
    if (!pack || this.left() !== 0) return;
    this.cart.addPack(pack, this.chosen());
    this.router.navigate(['/panier']);
  }
}
