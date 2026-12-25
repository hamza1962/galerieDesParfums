import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService } from '../core/api.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { SeoService } from '../core/seo.service';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <div class="container narrow">
      <h1>{{ 'faq.title' | t }}</h1>
      @for (i of items; track i) {
        <details>
          <summary>{{ 'faq.q' + i | t }}</summary>
          <p>{{ 'faq.a' + i | t: params() }}</p>
        </details>
      }
    </div>
  `,
  styles: [`
    details { background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 1rem 1.2rem; margin-bottom: .8rem; }
    summary { cursor: pointer; font-weight: 600; }
    p { margin: .8rem 0 0; color: var(--muted); }
  `],
})
export class FaqComponent {
  private i18n = inject(I18nService);
  private seo = inject(SeoService);
  private info = toSignal(inject(ApiService).shopInfo());
  readonly items = [1, 2, 3, 4];
  params(): Record<string, string | number> {
    const s = this.info();
    return s ? { local: s.localDeliveryFee, other: s.otherDeliveryFee, city: s.localCity, delay: s.deliveryDelay } : {};
  }
  constructor() {
    effect(() => this.seo.set(this.i18n.t('faq.title'), this.i18n.t('faq.a1'), {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: this.items.map(i => ({
        '@type': 'Question', name: this.i18n.t('faq.q' + i),
        acceptedAnswer: { '@type': 'Answer', text: this.i18n.t('faq.a' + i, this.params()) },
      })),
    }));
  }
}
