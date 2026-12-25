import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { Promo } from '../../core/models';

@Component({
  selector: 'app-admin-promos',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Codes promo</h2>
    <p class="muted">Pour une réduction sur un produit précis, renseignez « Ancien prix » dans la fiche produit : le badge Promo s'affiche automatiquement.</p>
    <form class="panel grid-form" (ngSubmit)="save()">
      <label>Code <input name="code" [(ngModel)]="edit.code" required placeholder="ETE2027" /></label>
      <label>Type
        <select name="type" [(ngModel)]="edit.type">
          <option value="PERCENT">Pourcentage (%)</option>
          <option value="FIXED">Montant fixe (DH)</option>
        </select>
      </label>
      <label>Valeur <input name="amount" type="number" min="0" step="0.01" [(ngModel)]="edit.amount" required /></label>
      <label>Achat minimum (DH) <input name="min" type="number" min="0" [(ngModel)]="edit.minSubtotal" /></label>
      <label>Début <input name="start" type="date" [(ngModel)]="edit.startsAt" /></label>
      <label>Fin <input name="end" type="date" [(ngModel)]="edit.endsAt" /></label>
      <label>Utilisations max <input name="max" type="number" min="1" [(ngModel)]="edit.maxUses" placeholder="illimité" /></label>
      <label class="check"><input type="checkbox" name="act" [(ngModel)]="edit.active" /> Actif</label>
      <label class="wide">Description (FR) <input name="dFr" [(ngModel)]="edit.descriptionFr" /></label>
      <label class="wide">Description (AR) <input name="dAr" dir="rtl" [(ngModel)]="edit.descriptionAr" /></label>
      <div class="actions wide">
        <button class="btn">{{ edit.id ? 'Enregistrer' : 'Créer le code' }}</button>
        @if (edit.id) { <button type="button" class="ghost" (click)="reset()">Annuler</button> }
      </div>
      @if (error()) { <p class="err wide">{{ error() }}</p> }
    </form>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Code</th><th>Réduction</th><th>Minimum</th><th>Période</th><th>Utilisé</th><th>Statut</th><th></th></tr></thead>
        <tbody>
          @for (p of list(); track p.id) {
            <tr>
              <td><code>{{ p.code }}</code></td>
              <td>{{ p.amount }}{{ p.type === 'PERCENT' ? ' %' : ' DH' }}</td>
              <td>{{ p.minSubtotal || 0 }} DH</td>
              <td>{{ p.startsAt || '…' }} → {{ p.endsAt || '…' }}</td>
              <td>{{ p.usedCount }}{{ p.maxUses ? ' / ' + p.maxUses : '' }}</td>
              <td>{{ p.active ? 'Actif' : 'Inactif' }}</td>
              <td class="right">
                <button class="link" (click)="startEdit(p)">Modifier</button>
                <button class="link danger" (click)="remove(p)">Supprimer</button>
              </td>
            </tr>
          } @empty { <tr><td colspan="7">Aucun code promo.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminPromosComponent {
  private api = inject(ApiService);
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
      error: e => this.error.set(errorMessage(e, 'Enregistrement impossible')),
    });
  }

  remove(p: Promo) {
    if (!confirm(`Supprimer le code ${p.code} ?`)) return;
    this.api.deletePromo(p.id!).subscribe(() => this.load());
  }
}
