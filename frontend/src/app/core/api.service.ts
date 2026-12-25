import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
  Label, Maison, Order, OrderRequest, OrderResult, OrderStatus, Product, Promo, PromoCheck, ShopInfo,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private shopInfo$?: Observable<ShopInfo>;

  // ---- Boutique ----
  labels() { return this.http.get<Label[]>('/api/labels'); }

  /** Maisons présentes en boutique, la plus représentée d'abord. */
  maisons() { return this.http.get<Maison[]>('/api/maisons'); }

  /** Avec plusieurs labels, seuls les produits qui les portent tous sont renvoyés. */
  products(filter: { labels?: string[]; maison?: string; q?: string } = {}) {
    let params = new HttpParams();
    if (filter.labels?.length) params = params.set('label', filter.labels.join(','));
    if (filter.maison) params = params.set('maison', filter.maison);
    if (filter.q) params = params.set('q', filter.q);
    return this.http.get<Product[]>('/api/products', { params });
  }

  product(slug: string) { return this.http.get<Product>(`/api/products/${encodeURIComponent(slug)}`); }

  shopInfo() {
    return (this.shopInfo$ ??= this.http.get<ShopInfo>('/api/shop-info').pipe(shareReplay(1)));
  }

  deliveryFee(city: string) {
    return this.http.get<{ fee: number }>('/api/delivery-fee', { params: { city } });
  }

  checkPromo(code: string, subtotal: number) {
    return this.http.get<PromoCheck>('/api/promos/check', { params: { code, subtotal } });
  }

  placeOrder(req: OrderRequest) { return this.http.post<OrderResult>('/api/orders', req); }

  // ---- Admin ----
  login(username: string, password: string) {
    return this.http.post<{ token: string }>('/api/auth/login', { username, password });
  }
  logout() { return this.http.post<void>('/api/auth/logout', {}); }

  adminProducts() { return this.http.get<Product[]>('/api/admin/products'); }
  saveProduct(p: Product) {
    return p.id ? this.http.put<Product>(`/api/admin/products/${p.id}`, p)
                : this.http.post<Product>('/api/admin/products', p);
  }
  deleteProduct(id: number) { return this.http.delete<void>(`/api/admin/products/${id}`); }

  adminLabels() { return this.http.get<Label[]>('/api/admin/labels'); }
  saveLabel(l: Label) {
    return l.id ? this.http.put<Label>(`/api/admin/labels/${l.id}`, l)
                : this.http.post<Label>('/api/admin/labels', l);
  }
  deleteLabel(id: number) { return this.http.delete<void>(`/api/admin/labels/${id}`); }

  /** Toutes les maisons, la plus utilisée d'abord. */
  adminMaisons() { return this.http.get<Maison[]>('/api/admin/maisons'); }
  saveMaison(m: Maison) {
    const body = { id: m.id, slug: m.slug, name: m.name, country: m.country };
    return m.id ? this.http.put<Maison>(`/api/admin/maisons/${m.id}`, body)
                : this.http.post<Maison>('/api/admin/maisons', body);
  }
  deleteMaison(id: number) { return this.http.delete<void>(`/api/admin/maisons/${id}`); }
  importMaisons(text: string) {
    return this.http.post<{ created: number; skipped: number; createdNames: string[] }>(
      '/api/admin/maisons/import', text, { headers: { 'Content-Type': 'text/plain' } });
  }

  adminPromos() { return this.http.get<Promo[]>('/api/admin/promos'); }
  savePromo(p: Promo) {
    return p.id ? this.http.put<Promo>(`/api/admin/promos/${p.id}`, p)
                : this.http.post<Promo>('/api/admin/promos', p);
  }
  deletePromo(id: number) { return this.http.delete<void>(`/api/admin/promos/${id}`); }

  uploadImage(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<{ url: string }>('/api/admin/uploads', fd);
  }

  adminOrders() { return this.http.get<Order[]>('/api/admin/orders'); }
  setOrderStatus(id: number, status: OrderStatus) {
    return this.http.patch<Order>(`/api/admin/orders/${id}/status`, { status });
  }
}

/** Extrait un message lisible d'une erreur HTTP Spring. */
export function errorMessage(err: any, fallback: string): string {
  return err?.error?.message || err?.error?.detail || fallback;
}
