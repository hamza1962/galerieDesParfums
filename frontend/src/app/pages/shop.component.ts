import { Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, debounceTime, map, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { SeoService } from '../core/seo.service';
import { ProductCardComponent } from '../shared/product-card.component';

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [FormsModule, RouterLink, TranslatePipe, ProductCardComponent],
  template: `
    <div class="container">
      <h1>{{ currentCategoryName() || ('shop.title' | t) }}</h1>
      <div class="filters">
        <div class="chips">
          <a [routerLink]="[]" [queryParams]="{ categorie: null }" queryParamsHandling="merge" [class.on]="!category()">{{ 'shop.all' | t }}</a>
          @for (c of categories(); track c.id) {
            <a [routerLink]="[]" [queryParams]="{ categorie: c.slug }" queryParamsHandling="merge" [class.on]="category() === c.slug">{{ i18n.pick(c, 'name') }}</a>
          }
        </div>
        <div class="right">
        <select [value]="maison() ?? ''" (change)="setMaison($any($event.target).value)" [attr.aria-label]="'shop.maison' | t">
          <option value="">{{ 'shop.allMaisons' | t }}</option>
          @for (m of maisons(); track m.id) {
            <option [value]="m.slug">{{ m.name }} ({{ m.productCount }})</option>
          }
        </select>
        <input type="search" [ngModel]="q()" (ngModelChange)="q.set($event)" [placeholder]="'shop.search' | t"
               [attr.aria-label]="'shop.search' | t" />
        </div>
      </div>
      @if (products(); as list) {
        <p class="muted">{{ 'shop.count' | t: { n: list.length } }}</p>
        <div class="grid">
          @for (p of list; track p.id) { <app-product-card [product]="p" /> }
          @empty { <p>{{ 'shop.empty' | t }}</p> }
        </div>
      } @else {
        <p>{{ 'loading' | t }}</p>
      }
    </div>
  `,
  styles: [`
    .filters { display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .chips { display: flex; flex-wrap: wrap; gap: .5rem; }
    .chips a { padding: .45rem .9rem; border: 1px solid var(--line); border-radius: 99px; text-decoration: none; color: inherit; font-size: .9rem; background: #fff; }
    .chips a.on { background: var(--ink); color: #fff; border-color: var(--ink); }
    .right { display: flex; gap: .6rem; flex-wrap: wrap; }
    input[type=search] { min-width: 240px; }
  `],
})
export class ShopComponent {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  readonly i18n = inject(I18nService);
  private seo = inject(SeoService);

  readonly categories = toSignal(this.api.categories(), { initialValue: [] });
  readonly maisons = toSignal(this.api.maisons(), { initialValue: [] });
  readonly category = toSignal(this.route.queryParamMap.pipe(map(m => m.get('categorie'))), { initialValue: null });
  readonly maison = toSignal(this.route.queryParamMap.pipe(map(m => m.get('maison'))), { initialValue: null });
  readonly q = signal('');
  readonly products = toSignal(
    combineLatest([toObservable(this.category), toObservable(this.maison), toObservable(this.q).pipe(debounceTime(250))]).pipe(
      switchMap(([category, maison, q]) => this.api.products({ category: category ?? undefined, maison: maison ?? undefined, q })),
    ),
  );
  readonly currentCategoryName = computed(() => {
    const c = this.categories().find(x => x.slug === this.category());
    const m = this.maisons().find(x => x.slug === this.maison());
    return [c ? this.i18n.pick(c, 'name') : '', m?.name ?? ''].filter(Boolean).join(' · ');
  });
  private router = inject(Router);

  setMaison(slug: string) {
    this.router.navigate([], { queryParams: { maison: slug || null }, queryParamsHandling: 'merge' });
  }

  constructor() {
    effect(() => this.seo.set(this.currentCategoryName() || this.i18n.t('shop.title'), this.i18n.t('home.subtitle')));
  }
}
