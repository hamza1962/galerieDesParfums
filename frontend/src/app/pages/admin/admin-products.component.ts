import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { Category, Maison, Product } from '../../core/models';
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
        <label>Catégorie
          <select name="cat" [(ngModel)]="categoryId" required>
            @for (c of categories(); track c.id) { <option [ngValue]="c.id">{{ c.nameFr }}</option> }
          </select>
        </label>
        <label>Genre
          <select name="gender" [(ngModel)]="p.gender">
            <option value="FEMME">Femme</option><option value="HOMME">Homme</option><option value="MIXTE">Mixte</option>
          </select>
        </label>
        <label>Prix (DH) <input name="price" type="number" min="0" step="0.01" [(ngModel)]="p.price" required /></label>
        <label>Ancien prix (promo, DH) <input name="oldPrice" type="number" min="0" step="0.01" [(ngModel)]="p.oldPrice" /></label>
        <label>Contenance (ml) <input name="ml" type="number" min="0" [(ngModel)]="p.volumeMl" /></label>
        <label>Stock <input name="stock" type="number" min="0" [(ngModel)]="p.stock" required /></label>
        <label class="wide">Description (FR) <textarea name="dFr" rows="3" [(ngModel)]="p.descriptionFr"></textarea></label>
        <label class="wide">Description (AR) <textarea name="dAr" rows="3" dir="rtl" [(ngModel)]="p.descriptionAr"></textarea></label>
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
        <thead><tr><th></th><th>Nom</th><th>Maison</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th><th></th></tr></thead>
        <tbody>
          @for (p of list(); track p.id) {
            <tr [class.dim]="!p.active">
              <td><app-product-image [product]="p" class="mini" /></td>
              <td><strong>{{ p.nameFr }}</strong><br /><small dir="rtl">{{ p.nameAr }}</small></td>
              <td>{{ p.maison?.name || '—' }}</td>
              <td>{{ p.category?.nameFr }}</td>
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
    .dim { opacity: .55; }
  `],
})
export class AdminProductsComponent {
  private api = inject(ApiService);
  readonly list = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly maisons = signal<Maison[]>([]);
  maisonId: number | null = null;
  readonly error = signal('');
  edit: Product | null = null;
  categoryId: number | null = null;

  constructor() {
    this.load();
    this.api.adminCategories().subscribe(c => this.categories.set(c));
  }

  load() {
    this.api.adminProducts().subscribe(l => this.list.set(l));
    this.api.adminMaisons().subscribe(m => this.maisons.set(m)); // recompte après chaque enregistrement
  }

  startNew() {
    this.error.set('');
    this.categoryId = this.categories()[0]?.id ?? null;
    this.maisonId = null;
    this.edit = { slug: '', nameFr: '', nameAr: '', maison: null, category: null, gender: 'MIXTE', price: 0, stock: 0,
                  accentColor: '#8e0aa6', featured: false, active: true };
  }

  startEdit(p: Product) {
    this.error.set('');
    this.edit = { ...p };
    this.categoryId = p.category?.id ?? null;
    this.maisonId = p.maison?.id ?? null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    const cat = this.categories().find(c => c.id === this.categoryId) ?? null;
    if (!cat) { this.error.set('Choisissez une catégorie'); return; }
    const maison = this.maisons().find(m => m.id === this.maisonId) ?? null;
    this.api.saveProduct({ ...this.edit, category: cat, maison: maison && { id: maison.id, name: maison.name } }).subscribe({
      next: () => { this.edit = null; this.load(); },
      error: e => this.error.set(errorMessage(e, 'Enregistrement impossible : vérifiez les champs obligatoires')),
    });
  }

  remove(p: Product) {
    if (!confirm(`Supprimer « ${p.nameFr} » ? Pour le cacher sans le supprimer, décochez « Visible ».`)) return;
    this.api.deleteProduct(p.id!).subscribe(() => this.load());
  }
}
