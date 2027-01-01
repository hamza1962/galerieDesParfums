import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, debounceTime, map, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { Label } from '../core/models';
import { SeoService } from '../core/seo.service';
import { ProductCardComponent } from '../shared/product-card.component';

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [FormsModule, RouterLink, TranslatePipe, ProductCardComponent],
  template: `
    <nav class="strip" [attr.aria-label]="'home.labels' | t">
      <a [routerLink]="[]" [queryParams]="{ labels: null }" queryParamsHandling="merge" [class.on]="!selected().length">{{ 'shop.all' | t }}</a>
      @for (l of labels(); track l.id) {
        <a [routerLink]="[]" [queryParams]="{ labels: toggled(l) }" queryParamsHandling="merge"
           [class.on]="selected().includes(l.slug)" [attr.aria-current]="selected().includes(l.slug) || null">{{ i18n.pick(l, 'name') }}</a>
      }
    </nav>
    <div class="container">
      <div class="crumbs"><a routerLink="/">{{ 'nav.home' | t }}</a> /
        @if (maisonSlug()) { <a routerLink="/maisons">{{ 'maisons.title' | t }}</a> / <span>{{ currentMaison()?.name }}</span> }
        @else { <span>{{ 'nav.shop' | t }}</span> }
      </div>
      <h1 class="title">{{ currentTitle() || ((maisonSlug() ? 'maisons.title' : 'shop.title') | t) }}</h1>
      @if (maisonSlug() && currentMaison()?.country; as c) { <p class="country">{{ i18n.country(c) }}</p> }
      <div class="filters">
        <span class="muted">@if (products(); as list) { {{ 'shop.count' | t: { n: list.length } }} }</span>
        <input #search type="search" [ngModel]="q()" (ngModelChange)="q.set($event)" [placeholder]="'shop.search' | t"
               [attr.aria-label]="'shop.search' | t" />
        <select [value]="maison() ?? ''" (change)="setMaison($any($event.target).value)" [attr.aria-label]="'shop.maison' | t">
          <option value="">{{ 'shop.allMaisons' | t }}</option>
          @for (m of maisons(); track m.id) {
            <option [value]="m.slug" [selected]="m.slug === maison()">{{ m.name }} ({{ m.productCount }})</option>
          }
        </select>
        <select [value]="sort()" (change)="sort.set($any($event.target).value)" [attr.aria-label]="'shop.sort' | t">
          <option value="">{{ 'shop.sortDefault' | t }}</option>
          <option value="asc">{{ 'shop.sortAsc' | t }}</option>
          <option value="desc">{{ 'shop.sortDesc' | t }}</option>
        </select>
      </div>
      @if (products(); as list) {
        <div class="grid">
          @for (p of sorted(); track p.id) { <app-product-card [product]="p" /> }
          @empty { <p>{{ (unknownMaison() ? 'maisons.notFound' : 'shop.empty') | t }}</p> }
        </div>
      } @else {
        <p>{{ 'loading' | t }}</p>
      }
    </div>
  `,
  styles: [`
    .strip { background: var(--plum); display: flex; flex-wrap: wrap; justify-content: center; gap: .3rem 1.6rem; padding: 1rem; margin-bottom: 1.6rem; }
    .strip a { color: #fff; text-decoration: none; text-transform: uppercase; font-size: .88rem; font-weight: 600; padding: .4rem 0; border-bottom: 2px solid transparent; white-space: nowrap; }
    .strip a:hover, .strip a.on { color: var(--lilac); border-color: var(--lilac); }
    .country { color: var(--muted); margin: -.4rem 0 1.4rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; margin-bottom: 1.8rem; }
    .filters span { margin-inline-end: auto; }
    .filters input { min-width: 260px; }
    @media (max-width: 700px) {
      .strip { flex-wrap: nowrap; justify-content: flex-start; overflow-x: auto; }
      .filters > * { flex: 1 1 40%; min-width: 0; } .filters span, .filters input { flex-basis: 100%; }
    }
  `],
})
export class ShopComponent {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  readonly i18n = inject(I18nService);
  private seo = inject(SeoService);

  readonly labels = toSignal(this.api.labels(), { initialValue: [] });
  readonly maisons = toSignal(this.api.maisons(), { initialValue: [] });
  private labelParam = toSignal(this.route.queryParamMap.pipe(map(m => m.get('labels') ?? '')), { initialValue: '' });
  /** Labels cochés ; le produit doit les porter tous. */
  readonly selected = computed(() => this.labelParam().split(',').filter(Boolean));
  /** Page d'une maison (/maisons/dior) ; dans la boutique, la maison est un filtre (?maison=dior). */
  readonly maisonSlug = toSignal(this.route.paramMap.pipe(map(m => m.get('maison'))), { initialValue: null });
  private maisonParam = toSignal(this.route.queryParamMap.pipe(map(m => m.get('maison'))), { initialValue: null });
  readonly maison = computed(() => this.maisonSlug() ?? this.maisonParam());
  readonly currentMaison = computed(() => this.maisons().find(x => x.slug === this.maison()));
  readonly unknownMaison = computed(() => !!this.maisonSlug() && !!this.maisons().length && !this.currentMaison());
  readonly q = signal('');
  readonly products = toSignal(
    combineLatest([toObservable(this.selected), toObservable(this.maison), toObservable(this.q).pipe(debounceTime(250))]).pipe(
      switchMap(([labels, maison, q]) => this.api.products({ labels, maison: maison ?? undefined, q })),
    ),
  );
  readonly sort = signal<'' | 'asc' | 'desc'>('');
  readonly sorted = computed(() => {
    const list = this.products() ?? [], s = this.sort();
    return s ? [...list].sort((a, b) => (s === 'asc' ? 1 : -1) * (a.price - b.price)) : list;
  });
  /** L'icône de recherche de l'en-tête ouvre la boutique avec ?recherche=1 : le champ prend le focus. */
  private searchBox = viewChild<ElementRef<HTMLInputElement>>('search');
  private wantsSearch = toSignal(this.route.queryParamMap.pipe(map(m => m.has('recherche'))), { initialValue: false });
  readonly currentTitle = computed(() => {
    const chosen = this.labels().filter(l => this.selected().includes(l.slug));
    const names = [this.i18n.labelNames(chosen), this.currentMaison()?.name ?? ''];
    // Sur la page d'une maison, son nom passe en premier.
    return (this.maisonSlug() ? names.reverse() : names).filter(Boolean).join(' · ');
  });
  private router = inject(Router);

  /** Paramètre d'URL après un clic sur un label : le choisit à la place de l'ancien, ou le retire s'il est déjà choisi. */
  toggled(l: Label): string | null {
    const s = this.selected();
    if (s.includes(l.slug)) return s.filter(x => x !== l.slug).join(',') || null;
    // Un seul choix par groupe : Femme remplace Homme, un label manuel remplace l'autre. « Décante » se combine avec les deux.
    const group = (x?: Label) => (x?.sexe ? 'sexe' : x?.decante ? 'decante' : 'manuel');
    const kept = s.filter(x => group(this.labels().find(o => o.slug === x)) !== group(l));
    return [...kept, l.slug].join(',');
  }

  setMaison(slug: string) {
    if (this.maisonSlug()) {
      this.router.navigate(slug ? ['/maisons', slug] : ['/boutique'], { queryParamsHandling: 'merge' });
      return;
    }
    this.router.navigate([], { queryParams: { maison: slug || null }, queryParamsHandling: 'merge' });
  }

  constructor() {
    effect(() => { if (this.wantsSearch()) this.searchBox()?.nativeElement.focus(); });
    effect(() => {
      const name = this.maisonSlug() && this.currentMaison()?.name;
      if (name) this.seo.set(this.i18n.t('maisons.seoTitle', { name }), this.i18n.t('maisons.seo', { name }));
      else this.seo.set(this.currentTitle() || this.i18n.t('shop.title'), this.i18n.t('home.subtitle'));
    });
  }
}
