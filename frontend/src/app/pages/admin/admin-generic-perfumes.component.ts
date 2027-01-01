import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { Label, Maison, Product } from '../../core/models';
import { ProductImageComponent } from '../../shared/product-image.component';
import { adminError } from './admin-texts';

const PAGE = 50;

/**
 * Parfums que le client peut mettre dans un pack Generic : ceux du catalogue qui sont cochés
 * (chaque case est enregistrée aussitôt), et ceux ajoutés ici avec marque, nom et sexe.
 */
@Component({
  selector: 'app-admin-generic-perfumes',
  standalone: true,
  imports: [FormsModule, TranslatePipe, ProductImageComponent],
  template: `
    <h2>{{ 'admin.genericPerfumes' | t }}</h2>
    <p class="muted">{{ 'admin.genericPerfumesHelp' | t }}</p>
    <form class="panel grid-form" (ngSubmit)="save()">
      <label>{{ 'admin.genericBrand' | t }}
        <input name="maison" list="maisons" maxlength="80" autocomplete="off" [(ngModel)]="edit.maison" required />
        <small class="muted">{{ 'admin.genericBrandHint' | t }}</small>
        <datalist id="maisons">@for (m of maisons(); track m.id) { <option [value]="m.name"></option> }</datalist>
      </label>
      <label>{{ 'admin.perfumeName' | t }} <input name="name" maxlength="200" autocomplete="off" [(ngModel)]="edit.name" required /></label>
      <label>{{ 'admin.sexe' | t }}
        <select name="sexe" [(ngModel)]="edit.sexeId" required>
          <option [ngValue]="null" disabled>— {{ 'admin.choose' | t }} —</option>
          @for (l of sexes(); track l.id) { <option [ngValue]="l.id">{{ i18n.pick(l, 'name') }}</option> }
        </select>
      </label>
      <div class="actions">
        <button class="btn" [disabled]="busy()">{{ (edit.id ? 'admin.save' : 'admin.addPerfume') | t }}</button>
        @if (edit.id) { <button type="button" class="ghost" (click)="reset()">{{ 'admin.cancel' | t }}</button> }
      </div>
      @if (formError()) { <p class="err wide">{{ formError() }}</p> }
    </form>
    <p><strong>{{ 'admin.genericCount' | t: { n: total() } }}</strong></p>
    <div class="panel tools">
      <input type="search" [value]="q()" (input)="q.set($any($event.target).value)" [placeholder]="'shop.search' | t" [attr.aria-label]="'shop.search' | t" />
      <select (change)="brand.set($any($event.target).value)" [attr.aria-label]="'admin.genericBrand' | t">
        <option value="">{{ 'generic.allBrands' | t }}</option>
        @for (b of brands(); track b) { <option [value]="b">{{ b }}</option> }
      </select>
      <label><input type="checkbox" [checked]="only()" (change)="only.set($any($event.target).checked)" /> {{ 'admin.genericOnly' | t }}</label>
      <button type="button" class="ghost" [disabled]="busy() || !toAdd().length" (click)="set(toAdd(), true)">{{ 'admin.genericAll' | t: { n: toAdd().length } }}</button>
      <button type="button" class="ghost" [disabled]="busy() || !toRemove().length" (click)="set(toRemove(), false)">{{ 'admin.genericNo' | t: { n: toRemove().length } }}</button>
    </div>
    @if (error()) { <p class="err">{{ error() }}</p> }
    <div class="table-wrap">
      <table>
        <thead><tr><th>{{ 'admin.genericOn' | t }}</th><th></th><th>{{ 'admin.name' | t }}</th><th>{{ 'admin.genericBrand' | t }}</th><th>{{ 'admin.sexe' | t }}</th><th>{{ 'admin.status' | t }}</th><th></th></tr></thead>
        <tbody>
          @for (p of visible(); track p.id) {
            <tr>
              <td><input type="checkbox" [checked]="p.generic" [disabled]="busy()" (change)="toggle(p, $any($event.target))" [attr.aria-label]="i18n.pick(p, 'name')" /></td>
              <td><app-product-image [product]="p" class="mini" /></td>
              <td><strong>{{ p.nameFr }}</strong>@if (p.nameAr !== p.nameFr) { <br /><small dir="rtl">{{ p.nameAr }}</small> }</td>
              <td>{{ p.maison?.name || '—' }}</td>
              <td>{{ i18n.pick(sexe(p), 'name') }}</td>
              <td>{{ (p.genericOnly ? 'admin.genericOnlyTag' : p.active ? 'admin.visible' : 'admin.hidden') | t }}</td>
              <td class="right">
                @if (p.genericOnly) {
                  <button class="link" (click)="startEdit(p)">{{ 'admin.edit' | t }}</button>
                  <button class="link danger" (click)="remove(p)">{{ 'admin.delete' | t }}</button>
                }
              </td>
            </tr>
          } @empty { <tr><td colspan="7">{{ 'admin.noPerfume' | t }}</td></tr> }
        </tbody>
      </table>
    </div>
    @if (shown().length > limit()) { <button type="button" class="ghost more" (click)="more()">{{ 'generic.more' | t: { n: shown().length - limit() } }}</button> }
  `,
  styles: [`
    .tools { display: flex; flex-wrap: wrap; gap: .8rem 1rem; align-items: center; }
    .tools input[type=search] { flex: 1; min-width: 220px; }
    .tools label { display: flex; align-items: center; gap: .5rem; }
    .tools button:disabled { opacity: .45; cursor: not-allowed; }
    td input[type=checkbox] { width: 20px; height: 20px; }
    .more { display: block; margin: 1.5rem auto 0; padding: .8rem 1.8rem; }
    .mini { width: 44px; }
  `],
})
export class AdminGenericPerfumesComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  readonly list = signal<Product[]>([]);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly q = signal('');
  readonly brand = signal('');
  readonly only = signal(false);

  readonly total = computed(() => this.list().filter(p => p.generic).length);
  readonly brands = computed(() => [...new Set(this.list().flatMap(p => p.maison ? [p.maison.name] : []))].sort((a, b) => a.localeCompare(b)));
  readonly shown = computed(() => {
    const q = this.q().trim().toLowerCase(), brand = this.brand();
    return this.list().filter(p => (!this.only() || p.generic) && (!brand || p.maison?.name === brand)
      && (!q || [p.nameFr, p.nameAr, p.maison?.name ?? ''].some(s => s.toLowerCase().includes(q))));
  });
  /** La liste peut dépasser 600 parfums : ils s'affichent par tranches. */
  readonly limit = signal(PAGE);
  readonly visible = computed(() => this.shown().slice(0, this.limit()));
  more() { this.limit.update(n => n + PAGE); }
  readonly toAdd = computed(() => this.shown().filter(p => !p.generic));
  readonly toRemove = computed(() => this.shown().filter(p => p.generic));

  readonly maisons = signal<Maison[]>([]);
  readonly sexes = signal<Label[]>([]);
  readonly formError = signal('');
  edit = this.blank();

  constructor() {
    this.load();
    this.api.adminLabels().subscribe(l => this.sexes.set(l.filter(x => x.sexe)));
  }

  load() {
    this.api.adminGenericPerfumes().subscribe(l => this.list.set([...l].sort((a, b) => a.nameFr.localeCompare(b.nameFr))));
    this.api.adminMaisons().subscribe(m => this.maisons.set(m));
  }

  sexe(p: Product) { return p.labels.find(l => l.sexe); }
  private blank(): { id?: number; maison: string; name: string; sexeId: number | null } { return { maison: '', name: '', sexeId: null }; }
  reset() { this.edit = this.blank(); this.formError.set(''); }
  startEdit(p: Product) {
    this.edit = { id: p.id, maison: p.maison?.name ?? '', name: p.nameFr, sexeId: this.sexe(p)?.id ?? null };
    this.formError.set('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save() {
    const { id, sexeId } = this.edit, maison = this.edit.maison.trim(), name = this.edit.name.trim();
    this.formError.set('');
    if (!maison || !name || !sexeId) { this.formError.set(this.i18n.t('admin.err.perfume')); return; }
    this.busy.set(true);
    this.api.saveGenericPerfume({ maison, name, sexeId }, id).subscribe({
      next: () => { this.busy.set(false); this.reset(); this.load(); },
      error: e => { this.busy.set(false); this.formError.set(adminError(this.i18n, e, 'admin.err.save')); },
    });
  }

  remove(p: Product) {
    if (!confirm(this.i18n.t('admin.confirmPerfume', { name: p.nameFr }))) return;
    this.error.set('');
    this.api.deleteGenericPerfume(p.id!).subscribe({
      next: () => { if (this.edit.id === p.id) this.reset(); this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.delete')),
    });
  }

  toggle(p: Product, box: HTMLInputElement) { this.set([p], box.checked, () => (box.checked = !!p.generic)); }

  set(products: Product[], available: boolean, undo?: () => void) {
    const ids = products.map(p => p.id!);
    this.error.set('');
    this.busy.set(true);
    this.api.setGenericPerfumes(ids, available).subscribe({
      next: () => {
        this.busy.set(false);
        this.list.update(l => l.map(p => ids.includes(p.id!) ? { ...p, generic: available } : p));
      },
      error: e => { this.busy.set(false); undo?.(); this.error.set(adminError(this.i18n, e, 'admin.err.save')); },
    });
  }
}
