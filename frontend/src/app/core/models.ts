/** Un produit peut porter plusieurs labels, ex. « Homme » et « Parfums de niche ». */
export interface Label {
  id?: number;
  slug: string;
  nameFr: string;
  nameAr: string;
  sortOrder: number;
  /** Homme, Femme ou Unisexe : un seul par produit, choisi dans la liste « Sexe ». */
  sexe?: boolean;
  /** « Décante » : posé automatiquement selon la case de la fiche produit. */
  decante?: boolean;
}

/** Capacité vendue en décante, avec son prix. */
export interface Decant { volumeMl: number; price: number; }

export interface Maison {
  id?: number;
  slug?: string;
  name: string;
  country?: string | null;
  /** Nombre de produits de cette maison (fourni par les listes triées). */
  productCount?: number;
}

export interface Product {
  id?: number;
  slug: string;
  nameFr: string;
  nameAr: string;
  maison?: Maison | null;
  descriptionFr?: string;
  descriptionAr?: string;
  topNotes?: string;
  heartNotes?: string;
  baseNotes?: string;
  labels: Label[];
  decants?: Decant[];
  price: number;
  oldPrice?: number | null;
  volumeMl?: number | null;
  stock: number;
  imageUrl?: string | null;
  accentColor?: string | null;
  featured: boolean;
  active: boolean;
}

export type PromoType = 'PERCENT' | 'FIXED';

export interface Promo {
  id?: number;
  code: string;
  descriptionFr?: string;
  descriptionAr?: string;
  type: PromoType;
  amount: number;
  minSubtotal?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  maxUses?: number | null;
  usedCount?: number;
  active: boolean;
}

export interface PromoCheck {
  code: string;
  type: PromoType;
  amount: number;
  discount: number;
  descriptionFr?: string;
  descriptionAr?: string;
}

export interface ShopInfo {
  localCity: string;
  localDeliveryFee: number;
  otherDeliveryFee: number;
  freeSampleThreshold: number;
  whatsappNumber: string;
  deliveryDelay: string;
}

export interface OrderRequest {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  note?: string;
  promoCode?: string;
  items: { productId: number; quantity: number; decantMl?: number }[];
}

export interface OrderResult {
  reference: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  freeSample: boolean;
}

export type OrderStatus = 'NOUVELLE' | 'CONFIRMEE' | 'EXPEDIEE' | 'LIVREE' | 'ANNULEE';

export interface Order {
  id: number;
  reference: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  note?: string;
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  total: number;
  freeSample: boolean;
  status: OrderStatus;
  createdAt: string;
  items: { productId: number; productName: string; unitPrice: number; quantity: number; decantMl?: number | null }[];
}
