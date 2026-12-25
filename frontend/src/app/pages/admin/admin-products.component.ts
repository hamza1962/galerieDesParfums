import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { Decant, Label, Maison, Product } from '../../core/models';
import { ProductImageComponent } from '../../shared/product-image.component';
import { slugify } from './slugify';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [FormsModule, ProductImageComponent],
  template: `
    <div class="head">
      <h2>Produits ({{ list().length }})</h2>
      @if (!edit) { <button class="btn" (click)="startNew()">+ Nouveau produit</button> }
    </div>

    @if (edit; as p) {
      <form class="panel grid-form" (ngSubmit)="save()">
        <label>Nom (FR) <input name="nameFr" [(ngModel)]="p.nameFr" (ngModelChange)="autoSlug()" required /></label>
        <label>Nom (AR) <input name="nameAr" [(ngModel)]="p.nameAr" dir="rtl" required /></label>
        <label>Slug (URL) <input name="slug" [(ngModel)]="p.slug" required /></label>
        <label>Maison de parfum
          <select name="maison" [(ngModel)]="maisonId">
            <option [ngValue]="null">— Aucune —</option>
            @for (m of maisons(); track m.id) { <option [ngValue]="m.id">{{ m.name }} ({{ m.productCount }})</option> }
          </select>
          <small class="muted">Les plus utilisées en premier. Manquante ? Ajoutez-la dans l'onglet Maisons.</small>
        </label>
        <label>Sexe
          <select name="sexe" [(ngModel)]="sexeId" required>
            <option [ngValue]="null" disabled>— Choisir —</option>
            @for (l of sexes(); track l.id) { <option [ngValue]="l.id">{{ l.nameFr }}</option> }
          </select>
        </label>
        <fieldset class="wide labels">
          <legend>Autres labels</legend>
          @for (l of otherLabels(); track l.id) {
            <label class="check">
              <input type="checkbox" [name]="'label' + l.id" [checked]="hasLabel(p, l)" (change)="toggleLabel(p, l)" /> {{ l.nameFr }}
            </label>
          }
        </fieldset>
        <label>Prix (DH) <input name="price" type="number" min="0" step="0.01" [(ngModel)]="p.price" required /></label>
        <label>Ancien prix (promo, DH) <input name="oldPrice" type="number" min="0" step="0.01" [(ngModel)]="p.oldPrice" /></label>
        <label>Contenance (ml) <input name="ml" type="number" min="0" [(ngModel)]="p.volumeMl" /></label>
        <label>Stock <input name="stock" type="number" min="0" [(ngModel)]="p.stock" required /></label>
        <label class="wide">Description (FR) <textarea name="dFr" rows="3" [(ngModel)]="p.descriptionFr"></textarea></label>
        <label class="wide">Description (AR) <textarea name="dAr" rows="3" dir="rtl" [(ngModel)]="p.descriptionAr"></textarea></label>
        <fieldset class="wide decant">
          <legend>Décante</legend>
          <label class="check"><input type="checkbox" name="decante" [(ngModel)]="decanteOn" (ngModelChange)="decanteChanged()" /> Disponible en décante</label>
          @if (decanteOn) {
            <div class="volumes">
              @for (r of decantRows; track r.volumeMl) {
                <div class="volume">
                  <label class="check"><input type="checkbox" [name]="'dv' + r.volumeMl" [(ngModel)]="r.on" /> {{ r.volumeMl }} ml</label>
                  <label>Prix (DH) <input type="number" min="0" step="0.01" [name]="'dp' + r.volumeMl" [(ngModel)]="r.price" [disabled]="!r.on"
                         [attr.aria-label]="'Prix de la décante ' + r.volumeMl + ' ml'" /></label>
                </div>
              }
            </div>
            <small class="muted">Cochez une ou plusieurs capacités. Les décantes ne diminuent pas le stock, qui compte les flacons entiers.</small>
          }
        </fieldset>
        <label>Notes de tête <input name="top" [(ngModel)]="p.topNotes" placeholder="Bergamote, Safran" /></label>
        <label>Notes de cœur <input name="heart" [(ngModel)]="p.heartNotes" /></label>
        <label>Notes de fond <input name="base" [(ngModel)]="p.baseNotes" /></label>
        <label>Couleur du flacon (sans photo) <input name="color" type="color" [(ngModel)]="p.accentColor" /></label>
        <div class="wide photo">
          <app-product-image [product]="p" class="preview" />
          <div>
            <label>Photo <input type="file" accept="image/jpeg,image/png,image/webp" (change)="upload($event)" /></label>
            <label>ou adresse de l'image <input name="img" [(ngModel)]="p.imageUrl" placeholder="https://…" /></label>
            @if (p.imageUrl) { <button type="button" class="link danger" (click)="p.imageUrl = null">Retirer la photo</button> }
          </div>
        </div>
        <label class="check"><input type="checkbox" name="feat" [(ngModel)]="p.featured" /> Mis en avant sur l'accueil</label>
        <label class="check"><input type="checkbox" name="act" [(ngModel)]="p.active" /> Visible dans la boutique</label>
        @if (error()) { <p class="err wide">{{ error() }}</p> }
        <div class="actions wide">
          <button class="btn">Enregistrer</button>
          <button type="button" class="ghost" (click)="edit = null">Annuler</button>
        </div>
      </form>
    }

    <div class="table-wrap">
      <table>
        <thead><tr><th></th><th>Nom</th><th>Maison</th><th>Labels</th><th>Prix</th><th>Stock</th><th>Statut</th><th></th></tr></thead>
        <tbody>
          @for (p of list(); track p.id) {
            <tr [class.dim]="!p.active">
              <td><app-product-image [product]="p" class="mini" /></td>
              <td><strong>{{ p.nameFr }}</strong><br /><small dir="rtl">{{ p.nameAr }}</small></td>
              <td>{{ p.maison?.name || '—' }}</td>
              <td>{{ i18n.labelNames(p.labels) }}</td>
              <td>{{ p.price }} DH @if (p.oldPrice) { <s>{{ p.oldPrice }}</s> }</td>
              <td [class.err]="p.stock === 0">{{ p.stock }}</td>
              <td>{{ p.active ? 'Visible' : 'Masqué' }}@if (p.featured) { · ★ }</td>
              <td class="right">
                <button class="link" (click)="startEdit(p)">Modifier</button>
                <button class="link danger" (click)="remove(p)">Supprimer</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .head { display: flex; justify-content: space-between; align-items: center; }
    .mini { width: 44px; }
    .preview { width: 120px; }
    .photo { display: flex; gap: 1rem; align-items: start; }
    .photo > div { display: flex; flex-direction: column; gap: .6rem; flex: 1; }
    .labels { border: 1px solid var(--line); border-radius: 8px; padding: .8rem 1rem; margin: 0; display: flex; flex-wrap: wrap; gap: .6rem 1.4rem; }
    .decant { border: 1px solid var(--line); border-radius: 8px; padding: .8rem 1rem; margin: 0; }
    .decant legend { font-size: .85rem; font-weight: 500; padding: 0 .4rem; }
    .volumes { display: flex; flex-wrap: wrap; gap: 1rem; margin: .8rem 0; }
    .volume { display: flex; flex-direction: column; gap: .5rem; width: 150px; }
    .volume input[type=number] { width: 100%; }
    .labels legend { font-size: .85rem; font-weight: 500; padding: 0 .4rem; }
    .dim { opacity: .55; }
  `],
})
export class AdminProductsComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  readonly list = signal<Product[]>([]);
  readonly labels = signal<Label[]>([]);
  readonly sexes = computed(() => this.labels().filter(l => l.sexe));
  readonly otherLabels = computed(() => this.labels().filter(l => !l.sexe && !l.decante));
  decanteOn = false;
  decantRows = this.toRows([]);
  sexeId: number | null = null;
  readonly maisons = signal<Maison[]>([]);
  maisonId: number | null = null;
  readonly error = signal('');
  edit: Product | null = null;

  constructor() {
    this.load();
    this.api.adminLabels().subscribe(l => this.labels.set(l));
  }

  load() {
    this.api.adminProducts().subscribe(l => this.list.set(l));
    this.api.adminMaisons().subscribe(m => this.maisons.set(m)); // recompte après chaque enregistrement
  }

  startNew() {
    this.error.set('');
    this.maisonId = null;
    this.sexeId = null;
    this.decanteOn = false;
    this.decantRows = this.toRows([]);
    this.edit = { slug: '', nameFr: '', nameAr: '', maison: null, labels: [], price: 0, stock: 0,
                  accentColor: '#8e0aa6', featured: false, active: true };
  }

  startEdit(p: Product) {
    this.error.set('');
    this.edit = { ...p };
    this.maisonId = p.maison?.id ?? null;
    this.sexeId = p.labels.find(l => l.sexe)?.id ?? null;
    this.decanteOn = !!p.decants?.length;
    this.decantRows = this.toRows(p.decants ?? []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private toRows(decants: Decant[]) {
    return [5, 10, 20].map(volumeMl => {
      const d = decants.find(x => x.volumeMl === volumeMl);
      return { volumeMl, on: !!d, price: d?.price ?? null as number | null };
    });
  }

  /** En cochant « décante », 10 ml est proposé d'office. */
  decanteChanged() {
    if (this.decanteOn && !this.decantRows.some(r => r.on)) this.decantRows.find(r => r.volumeMl === 10)!.on = true;
  }

  hasLabel(p: Product, l: Label) { return p.labels.some(x => x.id === l.id); }
  toggleLabel(p: Product, l: Label) {
    p.labels = this.hasLabel(p, l) ? p.labels.filter(x => x.id !== l.id) : [...p.labels, l];
  }

  autoSlug() { if (this.edit && !this.edit.id) this.edit.slug = slugify(this.edit.nameFr); }

  upload(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file || !this.edit) return;
    this.api.uploadImage(file).subscribe({
      next: r => { if (this.edit) this.edit.imageUrl = r.url; },
      error: e => this.error.set(errorMessage(e, 'Envoi de la photo impossible')),
    });
  }

  save() {
    if (!this.edit) return;
    const sexe = this.sexes().find(l => l.id === this.sexeId);
    if (!sexe) { this.error.set('Choisissez le sexe : Homme, Femme ou Unisexe'); return; }
    const rows = this.decanteOn ? this.decantRows.filter(r => r.on) : [];
    if (this.decanteOn && !rows.length) { this.error.set('Choisissez au moins une capacité de décante'); return; }
    const noPrice = rows.find(r => !r.price || r.price <= 0);
    if (noPrice) { this.error.set(`Indiquez le prix de la décante de ${noPrice.volumeMl} ml`); return; }
    const decants = rows.map(r => ({ volumeMl: r.volumeMl, price: r.price! }));
    const labels = [sexe, ...this.edit.labels.filter(l => !l.sexe)];
    const maison = this.maisons().find(m => m.id === this.maisonId) ?? null;
    this.api.saveProduct({ ...this.edit, labels, decants, maison: maison && { id: maison.id, name: maison.name } }).subscribe({
      next: () => { this.edit = null; this.load(); },
      error: e => this.error.set(errorMessage(e, 'Enregistrement impossible : vérifiez les champs obligatoires')),
    });
  }

  remove(p: Product) {
    if (!confirm(`Supprimer « ${p.nameFr} » ? Pour le cacher sans le supprimer, décochez « Visible ».`)) return;
    this.api.deleteProduct(p.id!).subscribe(() => this.load());
  }
}
