import { Routes } from '@angular/router';
import { adminGuard } from './core/auth.service';
import { HomeComponent } from './pages/home.component';
import { ShopComponent } from './pages/shop.component';
import { ProductComponent } from './pages/product.component';
import { CartComponent } from './pages/cart.component';
import { CheckoutComponent } from './pages/checkout.component';
import { ConfirmationComponent } from './pages/confirmation.component';
import { FaqComponent } from './pages/faq.component';
import { MaisonsComponent } from './pages/maisons.component';
import { GenericPacksComponent } from './pages/generic-packs.component';
import { GenericPackComponent } from './pages/generic-pack.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'boutique', component: ShopComponent },
  { path: 'maisons', component: MaisonsComponent },
  { path: 'maisons/:maison', component: ShopComponent }, // la boutique, limitée à une maison
  { path: 'generic', component: GenericPacksComponent },
  { path: 'generic/:id', component: GenericPackComponent }, // choix des parfums du pack
  { path: 'parfum/:slug', component: ProductComponent },
  { path: 'panier', component: CartComponent },
  { path: 'commande', component: CheckoutComponent },
  { path: 'merci', component: ConfirmationComponent },
  { path: 'faq', component: FaqComponent },
  {
    path: 'admin/connexion',
    loadComponent: () => import('./pages/admin/login.component').then(m => m.AdminLoginComponent),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin.component').then(m => m.AdminComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'commandes' },
      { path: 'commandes', loadComponent: () => import('./pages/admin/admin-orders.component').then(m => m.AdminOrdersComponent) },
      { path: 'produits', loadComponent: () => import('./pages/admin/admin-products.component').then(m => m.AdminProductsComponent) },
      { path: 'maisons', loadComponent: () => import('./pages/admin/admin-maisons.component').then(m => m.AdminMaisonsComponent) },
      { path: 'labels', loadComponent: () => import('./pages/admin/admin-labels.component').then(m => m.AdminLabelsComponent) },
      { path: 'generic-packs', loadComponent: () => import('./pages/admin/admin-generic-packs.component').then(m => m.AdminGenericPacksComponent) },
      { path: 'generic-parfums', loadComponent: () => import('./pages/admin/admin-generic-perfumes.component').then(m => m.AdminGenericPerfumesComponent) },
      { path: 'promos', loadComponent: () => import('./pages/admin/admin-promos.component').then(m => m.AdminPromosComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];
