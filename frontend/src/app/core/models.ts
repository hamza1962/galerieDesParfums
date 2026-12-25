export interface Category {
  id?: number;
  slug: string;
  nameFr: string;
  nameAr: string;
  sortOrder: number;
}

export interface Maison {
  id?: number;
  slug?: string;
  name: string;
  country?: string | null;
  /** Nombre de produits de cette maison (fourni par les listes triées). */
  productCount?: number;
}

export type Gender = 'HOMME' | 'FEMME' | 'MIXTE';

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
  category: Category | null;
  gender: Gender;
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
  items: { productId: number; quantity: number }[];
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
  items: { productId: number; productName: string; unitPrice: number; quantity: number }[];
}
