import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { Order, OrderStatus } from '../../core/models';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [DatePipe],
  template: `
    <h2>Commandes ({{ orders().length }})</h2>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Réf.</th><th>Date</th><th>Client</th><th>Ville</th><th>Articles</th><th>Total</th><th>Statut</th></tr></thead>
        <tbody>
          @for (o of orders(); track o.id) {
            <tr>
              <td><strong>{{ o.reference }}</strong></td>
              <td>{{ o.createdAt | date: 'dd/MM/yy HH:mm' }}</td>
              <td>{{ o.fullName }}<br /><a [href]="'tel:' + o.phone">{{ o.phone }}</a>
                  · <a [href]="whatsapp(o)" target="_blank" rel="noopener">WhatsApp</a></td>
              <td>{{ o.city }}<br /><small>{{ o.address }}</small></td>
              <td>
                @for (i of o.items; track $index) { <div>{{ i.quantity }} × {{ i.productName }}</div> }
                @if (o.freeSample) { <div class="tag">🎁 échantillon offert</div> }
                @if (o.note) { <small>« {{ o.note }} »</small> }
              </td>
              <td>{{ o.total }} DH
                @if (o.promoCode) { <br /><small>{{ o.promoCode }} −{{ o.discount }}</small> }
              </td>
              <td>
                <select [value]="o.status" (change)="setStatus(o, $any($event.target).value)">
                  @for (s of statuses; track s) { <option [value]="s">{{ s }}</option> }
                </select>
              </td>
            </tr>
          } @empty { <tr><td colspan="7">Aucune commande pour l'instant.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminOrdersComponent {
  private api = inject(ApiService);
  readonly orders = signal<Order[]>([]);
  readonly statuses: OrderStatus[] = ['NOUVELLE', 'CONFIRMEE', 'EXPEDIEE', 'LIVREE', 'ANNULEE'];

  constructor() { this.api.adminOrders().subscribe(o => this.orders.set(o)); }

  setStatus(o: Order, status: OrderStatus) {
    this.api.setOrderStatus(o.id, status).subscribe(u => this.orders.update(l => l.map(x => x.id === u.id ? u : x)));
  }

  whatsapp(o: Order) {
    const phone = o.phone.replace(/^0/, '212').replace(/^\+/, '');
    const msg = `Bonjour ${o.fullName}, nous confirmons votre commande ${o.reference} (${o.total} DH, paiement à la livraison).`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }
}
