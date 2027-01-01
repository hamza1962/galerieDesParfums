import { Injectable, computed, effect, signal } from '@angular/core';
import { GenericPack, Product } from './models';

/** decantMl : capacité de la décante, absente pour un flacon entier. */
export interface ProductLine { product: Product; quantity: number; decantMl?: number; pack?: undefined; }
/** Pack Generic composé par le client ; un parfum choisi deux fois est présent deux fois. */
export interface PackLine { pack: GenericPack; perfumes: Product[]; quantity: number; }
export type CartLine = ProductLine | PackLine;

export function unitPrice(l: CartLine): number {
  if (l.pack) return l.pack.price;
  return l.decantMl ? l.product.decants?.find(d => d.volumeMl === l.decantMl)?.price ?? 0 : l.product.price;
}

/** Une ligne par format (flacon ou décante), et une par composition de pack. */
export function lineKey(l: CartLine): string {
  if (l.pack) return `pack-${l.pack.id}-${l.perfumes.map(p => p.id!).sort((a, b) => a - b).join('.')}`;
  return `${l.product.id}-${l.decantMl ?? 'flacon'}`;
}

/** Parfums d'un pack regroupés, avec leur nombre. */
export function grouped(perfumes: Product[]): { product: Product; quantity: number }[] {
  const byId = new Map<number, { product: Product; quantity: number }>();
  for (const product of perfumes) {
    const g = byId.get(product.id!);
    if (g) g.quantity++; else byId.set(product.id!, { product, quantity: 1 });
  }
  return [...byId.values()];
}

/** Le stock compte les flacons entiers ; décantes et packs ne sont limités qu'à 20 par commande. */
function maxQuantity(l: CartLine): number { return l.pack || l.decantMl ? 20 : Math.min(l.product.stock, 20); }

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
    this.addLine({ product, quantity, decantMl });
  }

  addPack(pack: GenericPack, perfumes: Product[]) { this.addLine({ pack, perfumes, quantity: 1 }); }

  private addLine(added: CartLine) {
    const quantity = added.quantity;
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
