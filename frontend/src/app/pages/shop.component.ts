import { Component, computed, effect, inject, signal } from '@angular/core';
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
    <div class="container">
      <h1>{{ currentTitle() || ('shop.title' | t) }}</h1>
      <div class="filters">
        <div class="chips">
          <a [routerLink]="[]" [queryParams]="{ labels: null }" queryParamsHandling="merge" [class.on]="!selected().length">{{ 'shop.all' | t }}</a>
          @for (l of labels(); track l.id) {
            <a [routerLink]="[]" [queryParams]="{ labels: toggled(l) }" queryParamsHandling="merge"
               [class.on]="selected().includes(l.slug)" [attr.aria-current]="selected().includes(l.slug) || null">{{ i18n.pick(l, 'name') }}</a>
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

  readonly labels = toSignal(this.api.labels(), { initialValue: [] });
  readonly maisons = toSignal(this.api.maisons(), { initialValue: [] });
  private labelParam = toSignal(this.route.queryParamMap.pipe(map(m => m.get('labels') ?? '')), { initialValue: '' });
  /** Labels cochés ; le produit doit les porter tous. */
  readonly selected = computed(() => this.labelParam().split(',').filter(Boolean));
  readonly maison = toSignal(this.route.queryParamMap.pipe(map(m => m.get('maison'))), { initialValue: null });
  readonly q = signal('');
  readonly products = toSignal(
    combineLatest([toObservable(this.selected), toObservable(this.maison), toObservable(this.q).pipe(debounceTime(250))]).pipe(
      switchMap(([labels, maison, q]) => this.api.products({ labels, maison: maison ?? undefined, q })),
    ),
  );
  readonly currentTitle = computed(() => {
    const chosen = this.labels().filter(l => this.selected().includes(l.slug));
    const m = this.maisons().find(x => x.slug === this.maison());
    return [this.i18n.labelNames(chosen), m?.name ?? ''].filter(Boolean).join(' · ');
  });
  private router = inject(Router);

  /** Paramètre d'URL après un clic sur un label : l'ajoute, ou le retire s'il est déjà choisi. */
  toggled(l: Label): string | null {
    const s = this.selected();
    if (s.includes(l.slug)) return s.filter(x => x !== l.slug).join(',') || null;
    // Un parfum n'a qu'un sexe : choisir Femme remplace Homme.
    const kept = l.sexe ? s.filter(x => !this.labels().find(o => o.slug === x)?.sexe) : s;
    return [...kept, l.slug].join(',');
  }

  setMaison(slug: string) {
    this.router.navigate([], { queryParams: { maison: slug || null }, queryParamsHandling: 'merge' });
  }

  constructor() {
    effect(() => this.seo.set(this.currentTitle() || this.i18n.t('shop.title'), this.i18n.t('home.subtitle')));
  }
}
