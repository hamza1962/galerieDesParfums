import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { Promo } from '../../core/models';
import { adminError } from './admin-texts';

@Component({
  selector: 'app-admin-promos',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  template: `
    <h2>{{ 'admin.promoTitle' | t }}</h2>
    <p class="muted">{{ 'admin.promoHelp' | t }}</p>
    <form class="panel grid-form" (ngSubmit)="save()">
      <label>{{ 'admin.code' | t }} <input name="code" dir="ltr" [(ngModel)]="edit.code" required placeholder="ETE2027" /></label>
      <label>{{ 'admin.type' | t }}
        <select name="type" [(ngModel)]="edit.type">
          <option value="PERCENT">{{ 'admin.percent' | t }}</option>
          <option value="FIXED">{{ 'admin.fixed' | t }}</option>
        </select>
      </label>
      <label>{{ 'admin.value' | t }} <input name="amount" type="number" min="0" step="0.01" [(ngModel)]="edit.amount" required /></label>
      <label>{{ 'admin.minBuy' | t }} <input name="min" type="number" min="0" [(ngModel)]="edit.minSubtotal" /></label>
      <label>{{ 'admin.start' | t }} <input name="start" type="date" [(ngModel)]="edit.startsAt" /></label>
      <label>{{ 'admin.end' | t }} <input name="end" type="date" [(ngModel)]="edit.endsAt" /></label>
      <label>{{ 'admin.maxUses' | t }} <input name="max" type="number" min="1" [(ngModel)]="edit.maxUses" [placeholder]="'admin.unlimited' | t" /></label>
      <label class="check"><input type="checkbox" name="act" [(ngModel)]="edit.active" /> {{ 'admin.active' | t }}</label>
      <label class="wide">{{ 'admin.descFr' | t }} <input name="dFr" dir="ltr" [(ngModel)]="edit.descriptionFr" /></label>
      <label class="wide">{{ 'admin.descAr' | t }} <input name="dAr" dir="rtl" [(ngModel)]="edit.descriptionAr" /></label>
      <div class="actions wide">
        <button class="btn">{{ (edit.id ? 'admin.save' : 'admin.createCode') | t }}</button>
        @if (edit.id) { <button type="button" class="ghost" (click)="reset()">{{ 'admin.cancel' | t }}</button> }
      </div>
      @if (error()) { <p class="err wide">{{ error() }}</p> }
    </form>
    <div class="table-wrap">
      <table>
        <thead><tr><th>{{ 'admin.code' | t }}</th><th>{{ 'admin.discount' | t }}</th><th>{{ 'admin.min' | t }}</th><th>{{ 'admin.period' | t }}</th><th>{{ 'admin.used' | t }}</th><th>{{ 'admin.status' | t }}</th><th></th></tr></thead>
        <tbody>
          @for (p of list(); track p.id) {
            <tr>
              <td><code>{{ p.code }}</code></td>
              <td>{{ p.amount }}{{ p.type === 'PERCENT' ? ' %' : ' ' + ('currency' | t) }}</td>
              <td>{{ p.minSubtotal || 0 }} {{ 'currency' | t }}</td>
              <td><span dir="ltr">{{ p.startsAt || '…' }} → {{ p.endsAt || '…' }}</span></td>
              <td><span dir="ltr">{{ p.usedCount }}{{ p.maxUses ? ' / ' + p.maxUses : '' }}</span></td>
              <td>{{ (p.active ? 'admin.active' : 'admin.inactive') | t }}</td>
              <td class="right">
                <button class="link" (click)="startEdit(p)">{{ 'admin.edit' | t }}</button>
                <button class="link danger" (click)="remove(p)">{{ 'admin.delete' | t }}</button>
              </td>
            </tr>
          } @empty { <tr><td colspan="7">{{ 'admin.noPromo' | t }}</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminPromosComponent {
  private api = inject(ApiService);
  private i18n = inject(I18nService);
  readonly list = signal<Promo[]>([]);
  readonly error = signal('');
  edit: Promo = this.blank();

  constructor() { this.load(); }
  load() { this.api.adminPromos().subscribe(l => this.list.set(l)); }
  blank(): Promo { return { code: '', type: 'PERCENT', amount: 10, minSubtotal: 0, active: true }; }
  reset() { this.edit = this.blank(); this.error.set(''); }
  startEdit(p: Promo) { this.edit = { ...p }; }

  save() {
    this.error.set('');
    const p = { ...this.edit, startsAt: this.edit.startsAt || null, endsAt: this.edit.endsAt || null, maxUses: this.edit.maxUses || null };
    this.api.savePromo(p).subscribe({
      next: () => { this.reset(); this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.save')),
    });
  }

  remove(p: Promo) {
    if (!confirm(this.i18n.t('admin.confirmCode', { code: p.code }))) return;
    this.api.deletePromo(p.id!).subscribe(() => this.load());
  }
}
