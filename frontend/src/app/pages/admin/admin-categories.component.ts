import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../../core/api.service';
import { Category } from '../../core/models';
import { slugify } from './slugify';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Catégories</h2>
    <form class="panel grid-form" (ngSubmit)="save()">
      <label>Nom (FR) <input name="fr" [(ngModel)]="edit.nameFr" (ngModelChange)="autoSlug()" required /></label>
      <label>Nom (AR) <input name="ar" [(ngModel)]="edit.nameAr" dir="rtl" required /></label>
      <label>Slug (URL) <input name="slug" [(ngModel)]="edit.slug" required /></label>
      <label>Ordre <input name="o" type="number" [(ngModel)]="edit.sortOrder" /></label>
      <div class="actions">
        <button class="btn">{{ edit.id ? 'Enregistrer' : 'Ajouter la catégorie' }}</button>
        @if (edit.id) { <button type="button" class="ghost" (click)="reset()">Annuler</button> }
      </div>
      @if (error()) { <p class="err">{{ error() }}</p> }
    </form>
    <table>
      <thead><tr><th>Ordre</th><th>Nom FR</th><th>Nom AR</th><th>Slug</th><th></th></tr></thead>
      <tbody>
        @for (c of list(); track c.id) {
          <tr>
            <td>{{ c.sortOrder }}</td><td>{{ c.nameFr }}</td><td dir="rtl">{{ c.nameAr }}</td><td><code>{{ c.slug }}</code></td>
            <td class="right">
              <button class="link" (click)="startEdit(c)">Modifier</button>
              <button class="link danger" (click)="remove(c)">Supprimer</button>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class AdminCategoriesComponent {
  private api = inject(ApiService);
  readonly list = signal<Category[]>([]);
  readonly error = signal('');
  edit: Category = this.blank();
  private slugTouched = false;

  constructor() { this.load(); }
  load() { this.api.adminCategories().subscribe(l => this.list.set(l)); }
  blank(): Category { return { slug: '', nameFr: '', nameAr: '', sortOrder: (this.list?.().length ?? 0) + 1 }; }
  reset() { this.edit = this.blank(); this.slugTouched = false; this.error.set(''); }
  startEdit(c: Category) { this.edit = { ...c }; this.slugTouched = true; }
  autoSlug() { if (!this.edit.id) this.edit.slug = slugify(this.edit.nameFr); }

  save() {
    this.error.set('');
    this.api.saveCategory(this.edit).subscribe({
      next: () => { this.reset(); this.load(); },
      error: e => this.error.set(errorMessage(e, 'Enregistrement impossible')),
    });
  }

  remove(c: Category) {
    if (!confirm(`Supprimer la catégorie « ${c.nameFr} » ?`)) return;
    this.api.deleteCategory(c.id!).subscribe({
      next: () => this.load(),
      error: e => this.error.set(errorMessage(e, 'Suppression impossible')),
    });
  }
}
