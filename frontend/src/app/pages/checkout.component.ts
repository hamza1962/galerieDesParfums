import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, startWith, switchMap, of, map, catchError } from 'rxjs';
import { ApiService, errorMessage } from '../core/api.service';
import { CartService, grouped, lineKey, unitPrice } from '../core/cart.service';
import { I18nService, TranslatePipe } from '../core/i18n.service';
import { PromoCheck } from '../core/models';
import { SeoService } from '../core/seo.service';

export const MA_PHONE = /^(\+212|0)\s*[5-7](\s*\d){8}$/;

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe],
  template: `
    <div class="container narrow">
      <h1>{{ 'checkout.title' | t }}</h1>
      @if (cart.lines().length === 0) {
        <p>{{ 'cart.empty' | t }}</p>
        <a routerLink="/boutique" class="btn">{{ 'cart.continue' | t }}</a>
      } @else {
        <p class="cod">💵 {{ 'checkout.cod' | t }}</p>
        <div class="layout">
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <label>{{ 'checkout.fullName' | t }}
              <input formControlName="fullName" autocomplete="name" />
              @if (invalid('fullName')) { <small class="err">{{ 'checkout.required' | t }}</small> }
            </label>
            <label>{{ 'checkout.phone' | t }}
              <input formControlName="phone" type="tel" autocomplete="tel" placeholder="06 12 34 56 78" dir="ltr" />
              @if (invalid('phone')) { <small class="err">{{ 'checkout.phoneInvalid' | t }}</small> }
            </label>
            <label>{{ 'checkout.city' | t }}
              <input formControlName="city" autocomplete="address-level2" list="cities" />
              <datalist id="cities">
                @for (c of cities; track c) { <option [value]="c"></option> }
              </datalist>
              @if (invalid('city')) { <small class="err">{{ 'checkout.required' | t }}</small> }
            </label>
            <label>{{ 'checkout.address' | t }}
              <textarea formControlName="address" rows="2" autocomplete="street-address"></textarea>
              @if (invalid('address')) { <small class="err">{{ 'checkout.required' | t }}</small> }
            </label>
            <label>{{ 'checkout.note' | t }}
              <textarea formControlName="note" rows="2"></textarea>
            </label>
            @if (error()) { <p class="err box">{{ error() }}</p> }
            <button class="btn block" [disabled]="sending()">{{ (sending() ? 'checkout.sending' : 'checkout.submit') | t }}</button>
          </form>

          <aside class="summary">
            @for (l of cart.lines(); track key(l)) {
              <div class="row"><span>{{ l.quantity }} ×
                @if (l.pack) {
                  {{ 'generic.nav' | t }} – {{ i18n.packName(l.pack.perfumeCount, l.pack.volumeMl) }}
                  @for (g of grouped(l.perfumes); track g.product.id) { <small>{{ g.quantity }} × {{ i18n.pick(g.product, 'name') }} · {{ i18n.sexe(g.product.labels) }}</small> }
                } @else {
                  {{ i18n.pick(l.product, 'name') }}@if (l.decantMl) { ({{ 'product.decant' | t }} {{ l.decantMl }} ml) }
                }</span><span>{{ price(l) * l.quantity }} {{ 'currency' | t }}</span></div>
            }
            <hr />
            <div class="row"><span>{{ 'cart.subtotal' | t }}</span><span>{{ cart.subtotal() }} {{ 'currency' | t }}</span></div>

            <div class="promo">
              <input [value]="promoInput()" (input)="promoInput.set($any($event.target).value)" [placeholder]="'checkout.promo' | t"
                     [attr.aria-label]="'checkout.promo' | t" dir="ltr" />
              <button type="button" class="ghost" (click)="applyPromo()">{{ 'checkout.apply' | t }}</button>
            </div>
            @if (promoError()) { <small class="err">{{ promoError() }}</small> }
            @if (promo(); as p) {
              <div class="row ok"><span>{{ 'checkout.discount' | t }} ({{ p.code }})</span><span>−{{ discount() }} {{ 'currency' | t }}</span></div>
            }

            <div class="row"><span>{{ 'checkout.delivery' | t }}</span><span>{{ deliveryFee() }} {{ 'currency' | t }}</span></div>
            <hr />
            <div class="row total"><span>{{ 'checkout.total' | t }}</span><strong>{{ total() }} {{ 'currency' | t }}</strong></div>
          </aside>
        </div>
      }
    </div>
  `,
  styles: [`
    .cod { background: var(--soft); border: 1px solid var(--line); padding: .8rem 1rem; border-radius: 0; }
    .layout { display: grid; grid-template-columns: 1.2fr 1fr; gap: 2rem; align-items: start; }
    @media (max-width: 760px) { .layout { grid-template-columns: 1fr; } }
    form { display: flex; flex-direction: column; gap: 1rem; }
    label { display: flex; flex-direction: column; gap: .3rem; font-size: .9rem; font-weight: 500; }
    .summary { background: #fff; border: 1px solid var(--line); border-radius: 0; padding: 1.25rem; }
    .row { display: flex; justify-content: space-between; gap: 1rem; margin: .45rem 0; font-size: .95rem; }
    .row small { display: block; color: var(--muted); }
    .row.ok { color: #2f7a3f; }
    .total { font-size: 1.1rem; }
    hr { border: 0; border-top: 1px solid var(--line); }
    .promo { display: flex; gap: .5rem; margin: .8rem 0 .3rem; }
    .promo input { flex: 1; text-transform: uppercase; }
    .err { color: #b3261e; }
    .box { background: #fdecea; padding: .7rem; border-radius: 0; }
  `],
})
export class CheckoutComponent {
  readonly cart = inject(CartService);
  readonly key = lineKey;
  readonly price = unitPrice;
  readonly grouped = grouped;
  readonly i18n = inject(I18nService);
  private api = inject(ApiService);
  private router = inject(Router);
  private seo = inject(SeoService);

  readonly cities = ['Fès', 'Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Meknès', 'Agadir', 'Oujda', 'Kénitra', 'Tétouan', 'Salé', 'El Jadida'];

  readonly form = inject(FormBuilder).nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(MA_PHONE)]],
    city: ['', [Validators.required, Validators.maxLength(80)]],
    address: ['', [Validators.required, Validators.maxLength(300)]],
    note: [''],
  });

  readonly sending = signal(false);
  readonly error = signal('');
  readonly promoInput = signal('');
  readonly promo = signal<PromoCheck | null>(null);
  readonly promoError = signal('');

  readonly deliveryFee = toSignal(this.form.controls.city.valueChanges.pipe(
    startWith(''), debounceTime(300), distinctUntilChanged(),
    switchMap(city => city.trim()
      ? this.api.deliveryFee(city).pipe(map(r => r.fee), catchError(() => of(0)))
      : this.api.shopInfo().pipe(map(s => s.otherDeliveryFee))),
  ), { initialValue: 0 });

  /** La réduction est recalculée localement si le panier change, et toujours recalculée par le serveur. */
  readonly discount = computed(() => {
    const p = this.promo();
    if (!p) return 0;
    const sub = this.cart.subtotal();
    const d = p.type === 'PERCENT' ? Math.round(sub * p.amount) / 100 : p.amount;
    return Math.min(d, sub);
  });
  readonly total = computed(() => this.cart.subtotal() - this.discount() + this.deliveryFee());

  constructor() { effect(() => this.seo.set(this.i18n.t('checkout.title'), this.i18n.t('checkout.cod'))); }

  invalid(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  applyPromo() {
    const code = this.promoInput().trim();
    this.promoError.set('');
    if (!code) { this.promo.set(null); return; }
    this.api.checkPromo(code, this.cart.subtotal()).subscribe({
      next: p => this.promo.set(p),
      error: e => { this.promo.set(null); this.promoError.set(errorMessage(e, 'Code invalide')); },
    });
  }

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.sending()) return;
    this.sending.set(true);
    this.error.set('');
    const v = this.form.getRawValue();
    this.api.placeOrder({
      ...v,
      promoCode: this.promo()?.code,
      items: this.cart.lines().map(l => l.pack
        ? { packId: l.pack.id!, perfumeIds: l.perfumes.map(p => p.id!), quantity: l.quantity }
        : { productId: l.product.id!, quantity: l.quantity, decantMl: l.decantMl }),
    }).subscribe({
      next: res => {
        this.cart.clear();
        this.router.navigate(['/merci'], { state: { order: res } });
      },
      error: e => {
        this.sending.set(false);
        this.error.set(e.status === 0 ? this.i18n.t('checkout.error') : errorMessage(e, this.i18n.t('checkout.error')));
      },
    });
  }
}
