import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from './core/api.service';
import { CartService } from './core/cart.service';
import { I18nService, TranslatePipe } from './core/i18n.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  readonly i18n = inject(I18nService);
  readonly cart = inject(CartService);
  readonly info = toSignal(inject(ApiService).shopInfo());
  readonly year = new Date().getFullYear();
  readonly whatsapp = computed(() => {
    const s = this.info();
    return s ? `https://wa.me/${s.whatsappNumber}` : null;
  });
}
