import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { Order, OrderItem, OrderStatus } from '../../core/models';
import { adminError } from './admin-texts';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [DatePipe, TranslatePipe],
  template: `
    <h2>{{ 'admin.orders' | t }} ({{ orders().length }})</h2>
    @if (error()) { <p class="err">{{ error() }}</p> }
    <div class="table-wrap">
      <table>
        <thead><tr><th>{{ 'admin.ref' | t }}</th><th>{{ 'admin.date' | t }}</th><th>{{ 'admin.client' | t }}</th><th>{{ 'admin.city' | t }}</th><th>{{ 'admin.items' | t }}</th><th>{{ 'admin.total' | t }}</th><th>{{ 'admin.status' | t }}</th></tr></thead>
        <tbody>
          @for (o of orders(); track o.id) {
            <tr>
              <td><strong dir="ltr">{{ o.reference }}</strong></td>
              <td>{{ o.createdAt | date: 'dd/MM/yy HH:mm' }}</td>
              <td>{{ o.fullName }}<br /><a dir="ltr" [href]="'tel:' + o.phone">{{ o.phone }}</a>
                  · <a [href]="whatsapp(o)" target="_blank" rel="noopener">WhatsApp</a></td>
              <td>{{ o.city }}<br /><small>{{ o.address }}</small></td>
              <td>
                @for (i of o.items; track $index) { 
                  @if (i.packId) {
                    <div>{{ i.quantity }} × <strong>{{ 'generic.nav' | t }} – {{ i18n.packName(count(i), i.packVolumeMl!) }}</strong></div>
                    <ul class="perfumes">
                      @for (p of i.packPerfumes; track p.productId) { <li>{{ p.quantity }} × {{ p.name }}@if (p.maison) { – {{ p.maison }} }@if (p.sexe) { · {{ p.sexe }} }</li> }
                    </ul>
                  } @else {
                    <div>{{ i.quantity }} × {{ i.productName }}@if (i.decantMl) { <strong> ({{ 'admin.decantOf' | t: { ml: i.decantMl } }})</strong> }</div>
                  }
                }
                @if (o.freeSample) { <div class="tag">🎁 {{ 'admin.sample' | t }}</div> }
                @if (o.note) { <small>« {{ o.note }} »</small> }
              </td>
              <td>{{ o.total }} {{ 'currency' | t }}
                @if (o.promoCode) { <br /><small dir="ltr">{{ o.promoCode }} −{{ o.discount }}</small> }
              </td>
              <td>
                <select [value]="o.status" (change)="setStatus(o, $any($event.target))">
                  @for (s of statuses; track s) { <option [value]="s">{{ 'admin.status.' + s | t }}</option> }
                </select>
              </td>
            </tr>
          } @empty { <tr><td colspan="7">{{ 'admin.noOrders' | t }}</td></tr> }
        </tbody>
      </table>
    </div>
  `,
  styles: [`.perfumes { list-style: none; margin: 0 0 .4rem; padding-inline-start: 1.2rem; }`],
})
export class AdminOrdersComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  readonly orders = signal<Order[]>([]);
  readonly error = signal('');
  readonly statuses: OrderStatus[] = ['NOUVELLE', 'CONFIRMEE', 'EXPEDIEE', 'LIVREE', 'ANNULEE'];

  constructor() { this.api.adminOrders().subscribe(o => this.orders.set(o)); }

  /** Nombre de parfums dans un pack. */
  count(i: OrderItem) { return (i.packPerfumes ?? []).reduce((n, p) => n + p.quantity, 0); }

  setStatus(o: Order, select: HTMLSelectElement) {
    this.error.set('');
    this.api.setOrderStatus(o.id, select.value as OrderStatus).subscribe({
      next: u => this.orders.update(l => l.map(x => x.id === u.id ? u : x)),
      error: e => {
        select.value = o.status; // la liste reprend le statut réellement enregistré
        this.error.set(adminError(this.i18n, e, 'admin.err.status'));
      },
    });
  }

  /** Message au client, toujours en français : la langue choisie ici est celle de l'admin. */
  whatsapp(o: Order) {
    const phone = o.phone.replace(/^0/, '212').replace(/^\+/, '');
    const msg = `Bonjour ${o.fullName}, nous confirmons votre commande ${o.reference} (${o.total} DH, paiement à la livraison).`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }
}
