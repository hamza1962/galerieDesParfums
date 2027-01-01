import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { SeoService } from '../core/seo.service';

/** Packs Generic créés dans l'admin : le client en choisit un, puis le compose. */
@Component({
  selector: 'app-generic-packs',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <div class="container page">
      <div class="crumbs"><a routerLink="/">{{ 'nav.home' | t }}</a> / <span>{{ 'generic.nav' | t }}</span></div>
      <h1 class="title">{{ 'generic.title' | t }}</h1>
      <p class="muted">{{ 'generic.intro' | t }}</p>
      @if (packs(); as list) {
        <div class="packs">
          @for (p of list; track p.id) {
            <a class="pack" [routerLink]="['/generic', p.id]">
              <h2>{{ i18n.packName(p.perfumeCount, p.volumeMl) }}</h2>
              <dl>
                <div><dt>{{ 'generic.number' | t }}</dt><dd>{{ p.perfumeCount }}</dd></div>
                <div><dt>{{ 'generic.each' | t }}</dt><dd>{{ 'generic.ml' | t: { n: p.volumeMl } }}</dd></div>
              </dl>
              <strong class="price">{{ p.price }} {{ 'currency' | t }}</strong>
              <span class="btn block">{{ 'generic.choosePack' | t }}</span>
            </a>
          }
        </div>
        @if (!list.length) { <p>{{ 'generic.empty' | t }}</p> }
      } @else {
        <p>{{ 'loading' | t }}</p>
      }
    </div>
  `,
  styles: [`
    .page { padding-top: 1.6rem; }
    .page > .muted { margin: 0 0 2rem; }
    .packs { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr)); gap: 1.5rem; }
    .pack { display: flex; flex-direction: column; border: 1px solid var(--line); padding: 1.6rem; color: inherit; text-decoration: none; transition: border-color .15s; }
    .pack:hover { border-color: var(--accent); }
    h2 { margin: 0 0 1rem; font-size: 1.35rem; }
    dl { margin: 0 0 1.2rem; }
    dl div { display: flex; justify-content: space-between; gap: 1rem; padding: .5rem 0; border-bottom: 1px solid var(--line); }
    dt { color: var(--muted); } dd { margin: 0; font-weight: 600; white-space: nowrap; }
    .price { color: var(--accent); font-size: 1.6rem; font-weight: 600; margin: auto 0 1rem; }
  `],
})
export class GenericPacksComponent {
  readonly i18n = inject(I18nService);
  private seo = inject(SeoService);
  readonly packs = toSignal(inject(ApiService).genericPacks());

  constructor() { effect(() => this.seo.set(this.i18n.t('generic.title'), this.i18n.t('generic.intro'))); }
}
