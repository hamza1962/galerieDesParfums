import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { TranslatePipe } from '../core/i18n.service';
import { OrderResult } from '../core/models';

@Component({
  selector: 'app-confirmation',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <div class="container narrow center">
      <h1>{{ 'confirm.title' | t }}</h1>
      @if (order; as o) {
        <p>{{ 'confirm.text' | t: { ref: o.reference, delay: info()?.deliveryDelay ?? '24-48h' } }}</p>
        <p><strong>{{ 'confirm.total' | t: { total: o.total } }}</strong></p>
        @if (o.freeSample) { <p>🎁 {{ 'confirm.sample' | t }}</p> }
      }
      <a routerLink="/boutique" class="btn">{{ 'cart.continue' | t }}</a>
    </div>
  `,
  styles: [`.center { text-align: center; padding: 3rem 0; } p { margin: 1rem 0; }`],
})
export class ConfirmationComponent {
  readonly order: OrderResult | undefined = inject(Router).getCurrentNavigation()?.extras.state?.['order'] ?? history.state?.order;
  readonly info = toSignal(inject(ApiService).shopInfo());
}
