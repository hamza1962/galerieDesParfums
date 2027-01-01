import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { Maison } from '../../core/models';
import { adminError } from './admin-texts';

@Component({
  selector: 'app-admin-maisons',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  template: `
    <h2>{{ 'admin.maisonsTitle' | t }} ({{ list().length }})</h2>
    <p class="muted">{{ 'admin.maisonsHelp' | t }}</p>

    <div class="cols">
      <form class="panel grid-form" (ngSubmit)="save()">
        <label>{{ 'admin.name' | t }} <input name="name" [(ngModel)]="edit.name" required maxlength="80" /></label>
        <label>{{ 'admin.country' | t }} <input name="country" [(ngModel)]="edit.country" maxlength="60" /></label>
        <div class="actions wide">
          <button class="btn">{{ (edit.id ? 'admin.save' : 'admin.addMaison') | t }}</button>
          @if (edit.id) { <button type="button" class="ghost" (click)="reset()">{{ 'admin.cancel' | t }}</button> }
        </div>
        @if (error()) { <p class="err wide">{{ error() }}</p> }
      </form>

      <form class="panel" (ngSubmit)="doImport()">
        <label class="imp">{{ 'admin.importList' | t }}
          <textarea name="imp" rows="5" [(ngModel)]="importText"
                    [placeholder]="'admin.importHint' | t"></textarea>
        </label>
        <div class="imp-actions">
          <label class="ghost file">{{ 'admin.importFile' | t }}
            <input type="file" accept=".txt,.csv,text/plain,text/csv" (change)="readFile($event)" hidden />
          </label>
          <button class="btn" [disabled]="!importText.trim()">{{ 'admin.import' | t }}</button>
        </div>
        @if (importResult()) { <p class="ok">{{ importResult() }}</p> }
      </form>
    </div>

    <input type="search" class="filter" [placeholder]="'admin.filterMaisons' | t" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>{{ 'admin.maison' | t }}</th><th>{{ 'admin.country' | t }}</th><th>{{ 'admin.products' | t }}</th><th></th></tr></thead>
        <tbody>
          @for (m of filtered(); track m.id; let i = $index) {
            <tr>
              <td class="muted">{{ i + 1 }}</td>
              <td><strong>{{ m.name }}</strong></td>
              <td>{{ m.country ? i18n.country(m.country) : '—' }}</td>
              <td>{{ m.productCount }}</td>
              <td class="right">
                <button class="link" (click)="startEdit(m)">{{ 'admin.edit' | t }}</button>
                <button class="link danger" [disabled]="!!m.productCount" (click)="remove(m)"
                        [title]="m.productCount ? ('admin.maisonUsed' | t) : ''">{{ 'admin.delete' | t }}</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    .cols .grid-form { align-content: start; }
    @media (max-width: 800px) { .cols { grid-template-columns: 1fr; } }
    .imp { display: flex; flex-direction: column; gap: .3rem; font-size: .85rem; font-weight: 500; }
    .imp-actions { display: flex; gap: .6rem; justify-content: flex-end; align-items: center; margin-top: .8rem; flex-wrap: wrap; }
    .file { cursor: pointer; font-size: .85rem; }
    .ok { color: #2f7a3f; }
    .filter { margin-bottom: 1rem; min-width: 280px; }
    button[disabled].link { opacity: .35; cursor: not-allowed; }
  `],
})
export class AdminMaisonsComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  readonly list = signal<Maison[]>([]);
  readonly error = signal('');
  readonly importResult = signal('');
  readonly filter = signal('');
  readonly filtered = computed(() => {
    const f = this.filter().trim().toLowerCase();
    return f ? this.list().filter(m => m.name.toLowerCase().includes(f)) : this.list();
  });
  edit: Maison = { name: '', country: '' };
  importText = '';

  constructor() { this.load(); }
  load() { this.api.adminMaisons().subscribe(l => this.list.set(l)); }
  reset() { this.edit = { name: '', country: '' }; this.error.set(''); }
  startEdit(m: Maison) { this.edit = { ...m }; window.scrollTo({ top: 0, behavior: 'smooth' }); }

  save() {
    this.error.set('');
    this.api.saveMaison(this.edit).subscribe({
      next: () => { this.reset(); this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.save')),
    });
  }

  remove(m: Maison) {
    if (!confirm(this.i18n.t('admin.confirmMaison', { name: m.name }))) return;
    this.api.deleteMaison(m.id!).subscribe({
      next: () => this.load(),
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.delete')),
    });
  }

  readFile(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (file) file.text().then(t => (this.importText = t));
  }

  doImport() {
    this.importResult.set('');
    this.api.importMaisons(this.importText).subscribe({
      next: r => {
        this.importResult.set(this.i18n.t('admin.importResult', { created: r.created, skipped: r.skipped }));
        this.importText = '';
        this.load();
      },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.import')),
    });
  }
}
