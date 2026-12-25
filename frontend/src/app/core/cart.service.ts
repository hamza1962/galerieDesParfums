import { Injectable, computed, effect, signal } from '@angular/core';
import { Product } from './models';

export interface CartLine { product: Product; quantity: number; }

const KEY = 'am-cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly lines = signal<CartLine[]>(this.load());
  readonly count = computed(() => this.lines().reduce((n, l) => n + l.quantity, 0));
  readonly subtotal = computed(() => this.lines().reduce((s, l) => s + l.product.price * l.quantity, 0));

  constructor() {
    effect(() => localStorage.setItem(KEY, JSON.stringify(this.lines())));
  }

  add(product: Product, quantity = 1) {
    this.lines.update(lines => {
      const existing = lines.find(l => l.product.id === product.id);
      if (existing) {
        return lines.map(l => l === existing
          ? { ...l, quantity: Math.min(l.quantity + quantity, product.stock, 20) } : l);
      }
      return [...lines, { product, quantity: Math.min(quantity, product.stock, 20) }];
    });
  }

  setQuantity(productId: number, quantity: number) {
    if (quantity <= 0) return this.remove(productId);
    this.lines.update(lines => lines.map(l => l.product.id === productId
      ? { ...l, quantity: Math.min(quantity, l.product.stock, 20) } : l));
  }

  remove(productId: number) {
    this.lines.update(lines => lines.filter(l => l.product.id !== productId));
  }

  clear() { this.lines.set([]); }

  private load(): CartLine[] {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  }
}
