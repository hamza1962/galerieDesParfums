import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { I18nService, TranslatePipe } from '../../core/i18n.service';
import { Label, Product } from '../../core/models';
import { adminError } from './admin-texts';
import { slugify } from './slugify';

@Component({
  selector: 'app-admin-labels',
  standalone: true,
  imports: [FormsModule, TranslatePipe],
  template: `
    <h2>{{ 'admin.labels' | t }}</h2>
    <p class="muted">{{ 'admin.labelsHelp' | t }}</p>
    <form class="panel grid-form" (ngSubmit)="save()">
      <label>{{ 'admin.nameFr' | t }} <input name="fr" dir="ltr" [(ngModel)]="edit.nameFr" (ngModelChange)="autoSlug()" required /></label>
      <label>{{ 'admin.nameAr' | t }} <input name="ar" [(ngModel)]="edit.nameAr" dir="rtl" required /></label>
      <label>{{ 'admin.slug' | t }} <input name="slug" dir="ltr" [(ngModel)]="edit.slug" required /></label>
      <label>{{ 'admin.order' | t }} <input name="o" type="number" [(ngModel)]="edit.sortOrder" /></label>
      <div class="actions">
        <button class="btn">{{ (edit.id ? 'admin.save' : 'admin.addLabel') | t }}</button>
        @if (edit.id) { <button type="button" class="ghost" (click)="reset()">{{ 'admin.cancel' | t }}</button> }
      </div>
      @if (error()) { <p class="err">{{ error() }}</p> }
    </form>
    <table>
      <thead><tr><th>{{ 'admin.order' | t }}</th><th>{{ 'admin.colFr' | t }}</th><th>{{ 'admin.colAr' | t }}</th><th>{{ 'admin.colSlug' | t }}</th><th></th></tr></thead>
      <tbody>
        @for (c of list(); track c.id) {
          <tr>
            <td>{{ c.sortOrder }}</td><td>{{ c.nameFr }}@if (c.sexe) { <small class="muted">{{ 'admin.tagSexe' | t }}</small> }@if (c.decante) { <small class="muted">{{ 'admin.tagAuto' | t }}</small> }</td><td dir="rtl">{{ c.nameAr }}</td><td><code>{{ c.slug }}</code></td>
            <td class="right">
              <button class="link" (click)="startEdit(c)">{{ 'admin.edit' | t }}</button>
              @if (!c.sexe && !c.decante) { <button class="link danger" (click)="askRemove(c)">{{ 'admin.delete' | t }}</button> }
            </td>
          </tr>
        }
      </tbody>
    </table>

    <dialog #dialog aria-labelledby="del-title" (close)="target.set(null)">
      @if (target(); as t) {
        <h3 id="del-title">{{ 'admin.confirmLabel' | t: { name: i18n.pick(t, 'name') } }}</h3>
        @if (attached().length) {
          <div class="alert" role="alert">
            <strong>{{ (attached().length > 1 ? 'admin.attachedMany' : 'admin.attachedOne') | t: { n: attached().length } }}</strong>
            <ul>
              @for (p of attached().slice(0, 5); track p.id) { <li>{{ i18n.pick(p, 'name') }}</li> }
              @if (attached().length > 5) { <li>{{ 'admin.andMore' | t: { n: attached().length - 5 } }}</li> }
            </ul>
            {{ 'admin.detachInfo' | t }}
          </div>
          <label class="agree"><input type="checkbox" [checked]="agreed()" (change)="agreed.set($any($event.target).checked)" /> {{ 'admin.agree' | t }}</label>
        } @else {
          <p>{{ 'admin.unusedLabel' | t }}</p>
        }
        @if (dialogError()) { <p class="err">{{ dialogError() }}</p> }
        <div class="buttons">
          <button type="button" class="ghost" (click)="dialog.close()">{{ 'admin.cancel' | t }}</button>
          <button type="button" class="btn delete" [disabled]="busy() || (attached().length > 0 && !agreed())" (click)="confirmRemove(t)">{{ 'admin.delete' | t }}</button>
        </div>
      }
    </dialog>
  `,
  styles: [`
    dialog { border: 0; padding: 1.8rem; width: min(480px, calc(100vw - 2rem)); color: inherit; box-shadow: 0 10px 40px rgba(46, 11, 58, .3); }
    dialog::backdrop { background: rgba(46, 11, 58, .55); }
    h3 { margin: 0 0 1rem; font-size: 1.3rem; }
    .alert { background: #fdecea; border-inline-start: 4px solid #b3261e; padding: .9rem 1rem; }
    .alert ul { margin: .5rem 0; padding-inline-start: 1.2rem; }
    .agree { display: flex; align-items: center; gap: .6rem; margin: 1.1rem 0; font-weight: 600; cursor: pointer; }
    .buttons { display: flex; justify-content: flex-end; align-items: center; gap: .8rem; margin-top: 1.4rem; }
    .delete { background: #b3261e; }
    .delete:disabled { cursor: not-allowed; }
  `],
})
export class AdminLabelsComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  readonly list = signal<Label[]>([]);
  readonly error = signal('');
  /** Label en attente de confirmation, et produits qui le portent. */
  readonly target = signal<Label | null>(null);
  readonly attached = signal<Product[]>([]);
  readonly agreed = signal(false);
  readonly busy = signal(false);
  readonly dialogError = signal('');
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  edit: Label = this.blank();
  private slugTouched = false;

  constructor() { this.load(); }
  load() { this.api.adminLabels().subscribe(l => this.list.set(l)); }
  blank(): Label { return { slug: '', nameFr: '', nameAr: '', sortOrder: (this.list?.().length ?? 0) + 1 }; }
  reset() { this.edit = this.blank(); this.slugTouched = false; this.error.set(''); }
  startEdit(c: Label) { this.edit = { ...c }; this.slugTouched = true; }
  autoSlug() { if (!this.edit.id) this.edit.slug = slugify(this.edit.nameFr); }

  save() {
    this.error.set('');
    this.api.saveLabel(this.edit).subscribe({
      next: () => { this.reset(); this.load(); },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.save')),
    });
  }

  /** Cherche d'abord les produits concernés, pour que la fenêtre affiche la bonne alerte. */
  askRemove(c: Label) {
    this.error.set('');
    this.api.adminProducts().subscribe({
      next: products => {
        this.attached.set(products.filter(p => p.labels.some(l => l.id === c.id)));
        this.agreed.set(false);
        this.dialogError.set('');
        this.target.set(c);
        const d = this.dialog().nativeElement;
        if (!d.open) d.showModal();
      },
      error: e => this.error.set(adminError(this.i18n, e, 'admin.err.check')),
    });
  }

  confirmRemove(c: Label) {
    this.busy.set(true);
    this.api.deleteLabel(c.id!, this.agreed()).subscribe({
      next: () => {
        this.busy.set(false);
        this.dialog().nativeElement.close();
        if (this.edit.id === c.id) this.reset();
        this.load();
      },
      error: e => { this.busy.set(false); this.dialogError.set(adminError(this.i18n, e, 'admin.err.delete')); },
    });
  }
}
