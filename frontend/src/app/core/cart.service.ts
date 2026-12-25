import { Injectable, computed, effect, signal } from '@angular/core';
import { Product } from './models';

/** decantMl : capacité de la décante, absente pour un flacon entier. */
export interface CartLine { product: Product; quantity: number; decantMl?: number; }

export function unitPrice(l: CartLine): number {
  return l.decantMl ? l.product.decants?.find(d => d.volumeMl === l.decantMl)?.price ?? 0 : l.product.price;
}

/** Un même parfum peut être au panier en flacon et en décante : une ligne par format. */
export function lineKey(l: CartLine): string { return `${l.product.id}-${l.decantMl ?? 'flacon'}`; }

/** Le stock compte les flacons entiers ; une décante n'est limitée qu'à 20 par commande. */
function maxQuantity(l: CartLine): number { return l.decantMl ? 20 : Math.min(l.product.stock, 20); }

const KEY = 'am-cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly lines = signal<CartLine[]>(this.load());
  readonly count = computed(() => this.lines().reduce((n, l) => n + l.quantity, 0));
  readonly subtotal = computed(() => this.lines().reduce((s, l) => s + unitPrice(l) * l.quantity, 0));

  constructor() {
    effect(() => localStorage.setItem(KEY, JSON.stringify(this.lines())));
  }

  add(product: Product, quantity = 1, decantMl?: number) {
    const added: CartLine = { product, quantity, decantMl };
    const max = maxQuantity(added), key = lineKey(added);
    this.lines.update(lines => lines.some(l => lineKey(l) === key)
      ? lines.map(l => lineKey(l) === key ? { ...added, quantity: Math.min(l.quantity + quantity, max) } : l)
      : [...lines, { ...added, quantity: Math.min(quantity, max) }]);
  }

  setQuantity(line: CartLine, quantity: number) {
    if (quantity <= 0) return this.remove(line);
    this.lines.update(lines => lines.map(l => lineKey(l) === lineKey(line)
      ? { ...l, quantity: Math.min(quantity, maxQuantity(l)) } : l));
  }

  remove(line: CartLine) {
    this.lines.update(lines => lines.filter(l => lineKey(l) !== lineKey(line)));
  }

  clear() { this.lines.set([]); }

  private load(): CartLine[] {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  }
}
