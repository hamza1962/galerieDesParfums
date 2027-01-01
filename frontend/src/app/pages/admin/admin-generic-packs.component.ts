import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { GenericPack } from '../../core/models';
import { adminError } from './admin-texts';

/** Champs vides à la création : rien n'est proposé d'office. */
type PackForm = { id?: number; perfumeCount: number | null; volumeMl: number | null; price: number | null; active: boolean };

@Component({
  selector: 'app-admin-generic-packs',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  template: `
    <h2>{{ 'admin.genericPacks' | t }}</h2>
    <p class="muted">{{ 'admin.genericPacksHelp' | t }}</p>
    <form class="panel grid-form" (ngSubmit)="save()">
      <label>{{ 'generic.number' | t }} <input name="count" type="number" min="1" max="50" step="1" [(ngModel)]="edit.perfumeCount" required /></label>
      <label>{{ 'admin.volume' | t }} <input name="ml" type="number" min="1" max="1000" step="1" [(ngModel)]="edit.volumeMl" required /></label>
      <label>{{ 'admin.packPrice' | t }} <input name="price" type="number" min="0" step="0.01" [(ngModel)]="edit.price" required /></label>
      <div class="actions">
        <button class="btn">{{ (edit.id ? 'admin.save' : 'admin.newPack') | t }}</button>
        @if (edit.id) { <button type="button" class="ghost" (click)="reset()">{{ 'admin.cancel' | t }}</button> }
      </div>
      @if (error()) { <p class="err wide">{{ error() }}</p> }
    </form>
    <div class="table-wrap">
      <table>
        <thead><tr><th>{{ 'generic.number' | t }}</th><th>{{ 'admin.volume' | t }}</th><th>{{ 'admin.packPrice' | t }}</th><th>{{ 'admin.status' | t }}</th><th></th></tr></thead>
        <tbody>
          @for (p of list(); track p.id) {
            <tr>
              <td>{{ p.perfumeCount }}</td><td>{{ 'admin.ml' | t: { n: p.volumeMl } }}</td><td>{{ p.price }} {{ 'currency' | t }}</td>
              <td>{{ (p.active ? 'admin.visible' : 'admin.hidden') | t }}</td>
              <td class="right">
                <button class="link" (click)="startEdit(p)">{{ 'admin.edit' | t }}</button>
                <button class="link" (click)="toggle(p)">{{ (p.active ? 'admin.hide' : 'admin.show') | t }}</button>
                <button class="link danger" (click)="remove(p)">{{ 'admin.delete' | t }}</button>
              </td>
            </tr>
          } @empty { <tr><td colspan="5">{{ 'admin.noPack' | t }}</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminGenericPacksComponent {
  private api = inject(ApiService);
  private i18n = inject(I18nService);
  readonly list = signal<GenericPack[]>([]);
  readonly error = signal('');
  edit: PackForm = this.blank();

  constructor() { this.load(); }
  load() { this.api.adminGenericPacks().subscribe(l => this.list.set(l)); }
  blank(): PackForm { return { perfumeCount: null, volumeMl: null, price: null, active: true }; }
  reset() { this.edit = this.blank(); this.error.set(''); }
  startEdit(p: GenericPack) { this.edit = { ...p }; this.error.set(''); }

  save() {
    this.error.set('');
    const { perfumeCount, volumeMl, price } = this.edit;
    const whole = (n: number | null, max: number) => Number.isInteger(n) && n! >= 1 && n! <= max;
    if (!whole(perfumeCount, 50) || !whole(volumeMl, 1000) || !price || price < 0.01) {
      this.error.set(this.i18n.t('admin.err.pack'));
      return;
    }
    this.api.saveGenericPack({ ...this.edit, perfumeCount: perfumeCount!, volumeMl: volumeMl!, price }).subscribe({
      next: () => { this.reset(); this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.save')),
    });
  }

  /** Masque le pack dans la boutique, ou l'affiche de nouveau. */
  toggle(p: GenericPack) {
    this.error.set('');
    this.api.saveGenericPack({ ...p, active: !p.active }).subscribe({
      next: () => { if (this.edit.id === p.id) this.edit.active = !p.active; this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.save')),
    });
  }

  remove(p: GenericPack) {
    if (!confirm(this.i18n.t('admin.confirmPack', { name: this.i18n.packName(p.perfumeCount, p.volumeMl) }))) return;
    this.api.deleteGenericPack(p.id!).subscribe({
      next: () => { if (this.edit.id === p.id) this.reset(); this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.delete')),
    });
  }
}
