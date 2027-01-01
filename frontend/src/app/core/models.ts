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
  /** Proposé dans les packs Generic. */
  generic?: boolean;
  /** Créé seulement pour les packs : absent des produits et de la boutique. */
  genericOnly?: boolean;
}

/** Pack Generic : le client y met « perfumeCount » parfums, tous de la même contenance. */
export interface GenericPack {
  id?: number;
  perfumeCount: number;
  volumeMl: number;
  price: number;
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
  /** Un produit du catalogue, ou un pack Generic avec ses parfums (un même parfum peut être répété). */
  items: ({ productId: number; quantity: number; decantMl?: number } | { packId: number; perfumeIds: number[]; quantity: number })[];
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

export interface OrderItem {
  productId?: number | null;
  productName: string;
  unitPrice: number;
  quantity: number;
  decantMl?: number | null;
  packId?: number | null;
  packVolumeMl?: number | null;
  packPerfumes?: { productId: number; name: string; maison?: string | null; sexe?: string | null; quantity: number }[];
}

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
  items: OrderItem[];
}
