import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
  GenericPack, Label, Maison, Order, OrderRequest, OrderResult, OrderStatus, Product, Promo, PromoCheck, ShopInfo,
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

  /** Packs Generic proposés, et parfums que le client peut y mettre. */
  genericPacks() { return this.http.get<GenericPack[]>('/api/generic/packs'); }
  genericPerfumes() { return this.http.get<Product[]>('/api/generic/perfumes'); }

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
  /** detach : retire d'abord le label des produits qui le portent (sinon l'API refuse). */
  deleteLabel(id: number, detach = false) {
    return this.http.delete<void>(`/api/admin/labels/${id}`, { params: { detach } });
  }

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

  adminGenericPacks() { return this.http.get<GenericPack[]>('/api/admin/generic/packs'); }
  saveGenericPack(p: GenericPack) {
    return p.id ? this.http.put<GenericPack>(`/api/admin/generic/packs/${p.id}`, p)
                : this.http.post<GenericPack>('/api/admin/generic/packs', p);
  }
  deleteGenericPack(id: number) { return this.http.delete<void>(`/api/admin/generic/packs/${id}`); }
  /** Tout le catalogue, et les parfums créés seulement pour les packs. */
  adminGenericPerfumes() { return this.http.get<Product[]>('/api/admin/generic/perfumes'); }
  saveGenericPerfume(p: { maison: string; name: string; sexeId: number }, id?: number) {
    return id ? this.http.put<Product>(`/api/admin/generic/perfumes/${id}`, p)
              : this.http.post<Product>('/api/admin/generic/perfumes', p);
  }
  deleteGenericPerfume(id: number) { return this.http.delete<void>(`/api/admin/generic/perfumes/${id}`); }
  /** Ajoute des parfums à la sélection Generic, ou les en retire. */
  setGenericPerfumes(ids: number[], available: boolean) {
    return this.http.put<void>('/api/admin/generic/perfumes', { ids, available });
  }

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
