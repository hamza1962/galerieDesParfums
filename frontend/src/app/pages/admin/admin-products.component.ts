import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { Decant, Label, Maison, Product } from '../../core/models';
import { ProductImageComponent } from '../../shared/product-image.component';
import { adminError } from './admin-texts';
import { slugify } from './slugify';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [FormsModule, ProductImageComponent, TranslatePipe],
  template: `
    <div class="head">
      <h2>{{ 'admin.products' | t }} ({{ list().length }})</h2>
      @if (!edit) { <button class="btn" (click)="startNew()">+ {{ 'admin.newProduct' | t }}</button> }
    </div>

    @if (edit; as p) {
      <form class="panel grid-form" (ngSubmit)="save()">
        <label>{{ 'admin.nameFr' | t }} <input name="nameFr" dir="ltr" [(ngModel)]="p.nameFr" (ngModelChange)="autoSlug()" required /></label>
        <label>{{ 'admin.nameAr' | t }} <input name="nameAr" [(ngModel)]="p.nameAr" dir="rtl" required /></label>
        <label>{{ 'admin.slug' | t }} <input name="slug" dir="ltr" [(ngModel)]="p.slug" required /></label>
        <label>{{ 'admin.maisonOf' | t }}
          <select name="maison" [(ngModel)]="maisonId">
            <option [ngValue]="null">— {{ 'admin.none' | t }} —</option>
            @for (m of maisons(); track m.id) { <option [ngValue]="m.id">{{ m.name }} ({{ m.productCount }})</option> }
          </select>
          <small class="muted">{{ 'admin.maisonHint' | t }}</small>
        </label>
        <label>{{ 'admin.sexe' | t }}
          <select name="sexe" [(ngModel)]="sexeId" required>
            <option [ngValue]="null" disabled>— {{ 'admin.choose' | t }} —</option>
            @for (l of sexes(); track l.id) { <option [ngValue]="l.id">{{ i18n.pick(l, 'name') }}</option> }
          </select>
        </label>
        <fieldset class="wide labels">
          <legend>{{ 'admin.otherLabels' | t }}</legend>
          @for (l of otherLabels(); track l.id) {
            <label class="check">
              <input type="checkbox" [name]="'label' + l.id" [checked]="hasLabel(p, l)" (change)="toggleLabel(p, l)" /> {{ i18n.pick(l, 'name') }}
            </label>
          }
        </fieldset>
        <label>{{ 'admin.priceDh' | t }} <input name="price" type="number" min="0" step="0.01" [(ngModel)]="p.price" required /></label>
        <label>{{ 'admin.oldPrice' | t }} <input name="oldPrice" type="number" min="0" step="0.01" [(ngModel)]="p.oldPrice" /></label>
        <label>{{ 'admin.volume' | t }} <input name="ml" type="number" min="0" [(ngModel)]="p.volumeMl" /></label>
        <label>{{ 'admin.stock' | t }} <input name="stock" type="number" min="0" [(ngModel)]="p.stock" required /></label>
        <label class="wide">{{ 'admin.descFr' | t }} <textarea name="dFr" dir="ltr" rows="3" [(ngModel)]="p.descriptionFr"></textarea></label>
        <label class="wide">{{ 'admin.descAr' | t }} <textarea name="dAr" rows="3" dir="rtl" [(ngModel)]="p.descriptionAr"></textarea></label>
        <fieldset class="wide decant">
          <legend>{{ 'admin.decant' | t }}</legend>
          <label class="check"><input type="checkbox" name="decante" [(ngModel)]="decanteOn" (ngModelChange)="decanteChanged()" /> {{ 'admin.decantOn' | t }}</label>
          @if (decanteOn) {
            <div class="volumes">
              @for (r of decantRows; track r.volumeMl) {
                <div class="volume">
                  <label class="check"><input type="checkbox" [name]="'dv' + r.volumeMl" [(ngModel)]="r.on" /> {{ 'admin.ml' | t: { n: r.volumeMl } }}</label>
                  <label>{{ 'admin.priceDh' | t }} <input type="number" min="0" step="0.01" [name]="'dp' + r.volumeMl" [(ngModel)]="r.price" [disabled]="!r.on"
                         [attr.aria-label]="'admin.decantPrice' | t: { n: r.volumeMl }" /></label>
                </div>
              }
            </div>
            <small class="muted">{{ 'admin.decantHelp' | t }}</small>
          }
        </fieldset>
        <label>{{ 'admin.top' | t }} <input name="top" [(ngModel)]="p.topNotes" [placeholder]="'admin.notesHint' | t" /></label>
        <label>{{ 'admin.heart' | t }} <input name="heart" [(ngModel)]="p.heartNotes" /></label>
        <label>{{ 'admin.base' | t }} <input name="base" [(ngModel)]="p.baseNotes" /></label>
        <label>{{ 'admin.color' | t }} <input name="color" type="color" [(ngModel)]="p.accentColor" /></label>
        <div class="wide photo">
          <app-product-image [product]="p" class="preview" />
          <div>
            <label>{{ 'admin.photo' | t }} <input type="file" accept="image/jpeg,image/png,image/webp" (change)="upload($event)" /></label>
            <label>{{ 'admin.imageUrl' | t }} <input name="img" dir="ltr" [(ngModel)]="p.imageUrl" placeholder="https://…" /></label>
            @if (p.imageUrl) { <button type="button" class="link danger" (click)="p.imageUrl = null">{{ 'admin.removePhoto' | t }}</button> }
          </div>
        </div>
        <label class="check"><input type="checkbox" name="feat" [(ngModel)]="p.featured" /> {{ 'admin.featured' | t }}</label>
        <label class="check"><input type="checkbox" name="act" [(ngModel)]="p.active" /> {{ 'admin.visibleShop' | t }}</label>
        @if (error()) { <p class="err wide">{{ error() }}</p> }
        <div class="actions wide">
          <button class="btn">{{ 'admin.save' | t }}</button>
          <button type="button" class="ghost" (click)="edit = null">{{ 'admin.cancel' | t }}</button>
        </div>
      </form>
    }

    <div class="table-wrap">
      <table>
        <thead><tr><th></th><th>{{ 'admin.name' | t }}</th><th>{{ 'admin.maison' | t }}</th><th>{{ 'admin.labels' | t }}</th><th>{{ 'admin.price' | t }}</th><th>{{ 'admin.stock' | t }}</th><th>{{ 'admin.status' | t }}</th><th></th></tr></thead>
        <tbody>
          @for (p of list(); track p.id) {
            <tr [class.dim]="!p.active">
              <td><app-product-image [product]="p" class="mini" /></td>
              <td><strong>{{ p.nameFr }}</strong><br /><small dir="rtl">{{ p.nameAr }}</small></td>
              <td>{{ p.maison?.name || '—' }}</td>
              <td>{{ i18n.labelNames(p.labels) }}</td>
              <td>{{ p.price }} {{ 'currency' | t }} @if (p.oldPrice) { <s>{{ p.oldPrice }}</s> }</td>
              <td [class.err]="p.stock === 0">{{ p.stock }}</td>
              <td>{{ (p.active ? 'admin.visible' : 'admin.hidden') | t }}@if (p.featured) { · ★ }</td>
              <td class="right">
                <button class="link" (click)="startEdit(p)">{{ 'admin.edit' | t }}</button>
                <button class="link danger" (click)="remove(p)">{{ 'admin.delete' | t }}</button>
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
    .labels { border: 1px solid var(--line); border-radius: 0; padding: .8rem 1rem; margin: 0; display: flex; flex-wrap: wrap; gap: .6rem 1.4rem; }
    .decant { border: 1px solid var(--line); border-radius: 0; padding: .8rem 1rem; margin: 0; }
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
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.photo')),
    });
  }

  save() {
    if (!this.edit) return;
    const sexe = this.sexes().find(l => l.id === this.sexeId);
    if (!sexe) { this.error.set(this.i18n.t('admin.err.sexe')); return; }
    const rows = this.decanteOn ? this.decantRows.filter(r => r.on) : [];
    if (this.decanteOn && !rows.length) { this.error.set(this.i18n.t('admin.err.decant')); return; }
    const noPrice = rows.find(r => !r.price || r.price <= 0);
    if (noPrice) { this.error.set(this.i18n.t('admin.err.decantPrice', { n: noPrice.volumeMl })); return; }
    const decants = rows.map(r => ({ volumeMl: r.volumeMl, price: r.price! }));
    const labels = [sexe, ...this.edit.labels.filter(l => !l.sexe)];
    const maison = this.maisons().find(m => m.id === this.maisonId) ?? null;
    this.api.saveProduct({ ...this.edit, labels, decants, maison: maison && { id: maison.id, name: maison.name } }).subscribe({
      next: () => { this.edit = null; this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.fields')),
    });
  }

  remove(p: Product) {
    if (!confirm(this.i18n.t('admin.confirmProduct', { name: this.i18n.pick(p, 'name') }))) return;
    this.api.deleteProduct(p.id!).subscribe(() => this.load());
  }
}
