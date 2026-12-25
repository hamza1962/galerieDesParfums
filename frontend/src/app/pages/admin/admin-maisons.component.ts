import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { Maison } from '../../core/models';

@Component({
  selector: 'app-admin-maisons',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Maisons de parfum ({{ list().length }})</h2>
    <p class="muted">Triées de la plus utilisée (nombre de produits) à la moins utilisée. C'est aussi l'ordre de la liste
      dans les fiches produits et dans le filtre de la boutique.</p>

    <div class="cols">
      <form class="panel grid-form" (ngSubmit)="save()">
        <label>Nom <input name="name" [(ngModel)]="edit.name" required maxlength="80" /></label>
        <label>Pays <input name="country" [(ngModel)]="edit.country" maxlength="60" /></label>
        <div class="actions wide">
          <button class="btn">{{ edit.id ? 'Enregistrer' : 'Ajouter la maison' }}</button>
          @if (edit.id) { <button type="button" class="ghost" (click)="reset()">Annuler</button> }
        </div>
        @if (error()) { <p class="err wide">{{ error() }}</p> }
      </form>

      <form class="panel" (ngSubmit)="doImport()">
        <label class="imp">Importer une liste
          <textarea name="imp" rows="5" [(ngModel)]="importText"
                    placeholder="Une maison par ligne, ex.&#10;Lattafa;Émirats arabes unis&#10;Dior;France&#10;Rasasi"></textarea>
        </label>
        <div class="imp-actions">
          <label class="ghost file">Depuis un fichier .txt / .csv
            <input type="file" accept=".txt,.csv,text/plain,text/csv" (change)="readFile($event)" hidden />
          </label>
          <button class="btn" [disabled]="!importText.trim()">Importer</button>
        </div>
        @if (importResult()) { <p class="ok">{{ importResult() }}</p> }
      </form>
    </div>

    <input type="search" class="filter" placeholder="Filtrer les maisons" [ngModel]="filter()" (ngModelChange)="filter.set($event)" />
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Maison</th><th>Pays</th><th>Produits</th><th></th></tr></thead>
        <tbody>
          @for (m of filtered(); track m.id; let i = $index) {
            <tr>
              <td class="muted">{{ i + 1 }}</td>
              <td><strong>{{ m.name }}</strong></td>
              <td>{{ m.country || '—' }}</td>
              <td>{{ m.productCount }}</td>
              <td class="right">
                <button class="link" (click)="startEdit(m)">Modifier</button>
                <button class="link danger" [disabled]="!!m.productCount" (click)="remove(m)"
                        [title]="m.productCount ? 'Utilisée par des produits' : ''">Supprimer</button>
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
      error: e => this.error.set(errorMessage(e, 'Enregistrement impossible')),
    });
  }

  remove(m: Maison) {
    if (!confirm(`Supprimer la maison « ${m.name} » ?`)) return;
    this.api.deleteMaison(m.id!).subscribe({
      next: () => this.load(),
      error: e => this.error.set(errorMessage(e, 'Suppression impossible')),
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
        this.importResult.set(`${r.created} maison(s) ajoutée(s), ${r.skipped} déjà présente(s) ou ignorée(s).`);
        this.importText = '';
        this.load();
      },
      error: e => this.error.set(errorMessage(e, 'Import impossible')),
    });
  }
}
