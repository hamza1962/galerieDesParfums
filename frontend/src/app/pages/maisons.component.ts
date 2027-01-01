import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { SeoService } from '../core/seo.service';
import { MaisonCardComponent, productByMaison } from '../shared/maison-card.component';

/** Maisons ayant au moins un parfum en boutique, la plus représentée d'abord. */
@Component({
  selector: 'app-maisons',
  standalone: true,
  imports: [RouterLink, TranslatePipe, MaisonCardComponent],
  template: `
    <div class="container page">
      <div class="crumbs"><a routerLink="/">{{ 'nav.home' | t }}</a> / <span>{{ 'maisons.title' | t }}</span></div>
      <h1 class="title">{{ 'maisons.title' | t }}</h1>
      <p class="muted">{{ 'maisons.intro' | t }}</p>
      @if (maisons(); as list) {
        <div class="grid">
          @for (m of list; track m.id) { <app-maison-card [maison]="m" [product]="images().get(m.slug!)" /> }
        </div>
        @if (!list.length) { <p>{{ 'maisons.empty' | t }}</p> }
      } @else {
        <p>{{ 'loading' | t }}</p>
      }
    </div>
  `,
  styles: [`.page { padding-top: 1.6rem; } .muted { margin: 0 0 2rem; }`],
})
export class MaisonsComponent {
  private api = inject(ApiService);
  private i18n = inject(I18nService);
  private seo = inject(SeoService);
  readonly maisons = toSignal(this.api.maisons());
  private products = toSignal(this.api.products(), { initialValue: [] });
  readonly images = computed(() => productByMaison(this.products()));

  constructor() {
    effect(() => this.seo.set(this.i18n.t('maisons.title'), this.i18n.t('maisons.intro')));
  }
}
