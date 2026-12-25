import { DOCUMENT } from '@angular/common';
import { Injectable, Pipe, PipeTransform, effect, inject, signal } from '@angular/core';
import { Label } from './models';

export type Lang = 'fr' | 'ar';

const DICT: Record<string, { fr: string; ar: string }> = {
  'brand': { fr: 'Galerie des Parfums', ar: 'رواق العطور' },
  'tagline': { fr: 'Parfumerie en ligne au Maroc', ar: 'متجر عطور عبر الإنترنت في المغرب' },
  'nav.home': { fr: 'Accueil', ar: 'الرئيسية' },
  'nav.shop': { fr: 'Boutique', ar: 'المتجر' },
  'nav.cart': { fr: 'Panier', ar: 'السلة' },
  'nav.faq': { fr: 'Questions fréquentes', ar: 'الأسئلة الشائعة' },
  'lang.switch': { fr: 'العربية', ar: 'Français' },
  'banner': {
    fr: 'Paiement à la livraison partout au Maroc · Livraison {delay} · Échantillon offert dès {threshold} DH',
    ar: 'الدفع عند الاستلام في جميع أنحاء المغرب · التوصيل خلال {delay} · عينة مجانية ابتداءً من {threshold} درهم',
  },
  'home.title': { fr: 'Des parfums qui racontent une histoire', ar: 'عطور تحكي قصة' },
  'home.subtitle': {
    fr: 'Créateurs, ambres orientaux, ouds et bakhour, sélectionnés avec soin et livrés chez vous.',
    ar: 'عطور المصممين، العنبر الشرقي، العود والبخور، مختارة بعناية وتصلك إلى باب بيتك.',
  },
  'home.cta': { fr: 'Découvrir la boutique', ar: 'اكتشف المتجر' },
  'home.featured': { fr: 'Nos coups de cœur', ar: 'اختياراتنا المفضلة' },
  'home.labels': { fr: 'Parcourir par univers', ar: 'تصفح حسب التصنيف' },
  'home.why': { fr: 'Pourquoi commander chez nous', ar: 'لماذا تطلب منا' },
  'why.cod': { fr: 'Vous payez à la livraison, en espèces.', ar: 'تدفع عند الاستلام نقداً.' },
  'why.delivery': { fr: 'Livraison {local} DH à {city}, {other} DH ailleurs.', ar: 'التوصيل {local} درهم في {city}، و{other} درهم في باقي المدن.' },
  'why.sample': { fr: 'Un échantillon offert dès {threshold} DH d\'achat.', ar: 'عينة مجانية لكل طلب ابتداءً من {threshold} درهم.' },
  'why.whatsapp': { fr: 'Un conseil ? Écrivez-nous sur WhatsApp.', ar: 'تحتاج نصيحة؟ راسلنا على واتساب.' },
  'shop.title': { fr: 'Tous nos parfums', ar: 'جميع عطورنا' },
  'shop.maison': { fr: 'Maison de parfum', ar: 'دار العطور' },
  'shop.allMaisons': { fr: 'Toutes les maisons', ar: 'جميع الدور' },
  'shop.all': { fr: 'Tout', ar: 'الكل' },
  'shop.search': { fr: 'Rechercher un parfum ou une maison', ar: 'ابحث عن عطر أو دار عطور' },
  'shop.empty': { fr: 'Aucun produit ne correspond à votre recherche.', ar: 'لا توجد منتجات مطابقة لبحثك.' },
  'shop.count': { fr: '{n} produit(s)', ar: '{n} منتج' },
  'product.add': { fr: 'Ajouter au panier', ar: 'أضف إلى السلة' },
  'product.added': { fr: 'Ajouté au panier', ar: 'تمت الإضافة إلى السلة' },
  'product.outOfStock': { fr: 'Rupture de stock', ar: 'نفد من المخزون' },
  'product.notes': { fr: 'Notes olfactives', ar: 'المكونات العطرية' },
  'product.top': { fr: 'Notes de tête', ar: 'المقدمة' },
  'product.heart': { fr: 'Notes de cœur', ar: 'القلب' },
  'product.base': { fr: 'Notes de fond', ar: 'القاعدة' },
  'product.format': { fr: 'Format', ar: 'الحجم' },
  'product.bottle': { fr: 'Flacon', ar: 'قارورة' },
  'product.decant': { fr: 'Décante', ar: 'ديكانت' },
  'product.quantity': { fr: 'Quantité', ar: 'الكمية' },
  'product.askWhatsapp': { fr: 'Une question sur ce parfum ?', ar: 'لديك سؤال عن هذا العطر؟' },
  'product.notFound': { fr: 'Ce produit n\'existe pas ou n\'est plus disponible.', ar: 'هذا المنتج غير موجود أو لم يعد متوفراً.' },
  'product.promo': { fr: 'Promo', ar: 'تخفيض' },
  'cart.title': { fr: 'Votre panier', ar: 'سلة التسوق' },
  'cart.empty': { fr: 'Votre panier est vide.', ar: 'سلتك فارغة.' },
  'cart.continue': { fr: 'Continuer mes achats', ar: 'متابعة التسوق' },
  'cart.subtotal': { fr: 'Sous-total', ar: 'المجموع الفرعي' },
  'cart.remove': { fr: 'Retirer', ar: 'حذف' },
  'cart.checkout': { fr: 'Passer la commande', ar: 'إتمام الطلب' },
  'cart.sampleLeft': { fr: 'Plus que {left} DH pour recevoir un échantillon offert.', ar: 'تبقى {left} درهم للحصول على عينة مجانية.' },
  'cart.sampleOk': { fr: 'Bravo, un échantillon vous sera offert.', ar: 'رائع، ستحصل على عينة مجانية.' },
  'checkout.title': { fr: 'Finaliser la commande', ar: 'إتمام الطلب' },
  'checkout.cod': { fr: 'Paiement à la livraison : vous payez en espèces à la réception du colis.', ar: 'الدفع عند الاستلام: تدفع نقداً عند استلام الطرد.' },
  'checkout.fullName': { fr: 'Nom complet', ar: 'الاسم الكامل' },
  'checkout.phone': { fr: 'Téléphone', ar: 'رقم الهاتف' },
  'checkout.city': { fr: 'Ville', ar: 'المدينة' },
  'checkout.address': { fr: 'Adresse de livraison', ar: 'عنوان التوصيل' },
  'checkout.note': { fr: 'Remarque (facultatif)', ar: 'ملاحظة (اختياري)' },
  'checkout.promo': { fr: 'Code promo', ar: 'رمز التخفيض' },
  'checkout.apply': { fr: 'Appliquer', ar: 'تطبيق' },
  'checkout.discount': { fr: 'Réduction', ar: 'التخفيض' },
  'checkout.delivery': { fr: 'Livraison', ar: 'التوصيل' },
  'checkout.total': { fr: 'Total à payer à la livraison', ar: 'المبلغ المستحق عند الاستلام' },
  'checkout.submit': { fr: 'Confirmer ma commande', ar: 'تأكيد الطلب' },
  'checkout.sending': { fr: 'Envoi en cours…', ar: 'جارٍ الإرسال…' },
  'checkout.required': { fr: 'Champ obligatoire', ar: 'حقل إجباري' },
  'checkout.phoneInvalid': { fr: 'Numéro marocain attendu, ex. 06 12 34 56 78', ar: 'رقم مغربي مطلوب، مثال 06 12 34 56 78' },
  'checkout.error': { fr: 'La commande n\'a pas pu être envoyée. Réessayez ou contactez-nous sur WhatsApp.', ar: 'تعذر إرسال الطلب. حاول مرة أخرى أو تواصل معنا على واتساب.' },
  'confirm.title': { fr: 'Merci pour votre commande !', ar: 'شكراً على طلبك!' },
  'confirm.text': { fr: 'Votre commande {ref} est enregistrée. Nous vous appelons pour la confirmer, puis elle est livrée en {delay}.', ar: 'تم تسجيل طلبك {ref}. سنتصل بك لتأكيده، ثم يصلك خلال {delay}.' },
  'confirm.total': { fr: 'Montant à payer à la livraison : {total} DH', ar: 'المبلغ المستحق عند الاستلام: {total} درهم' },
  'confirm.sample': { fr: 'Un échantillon offert sera ajouté à votre colis.', ar: 'ستضاف عينة مجانية إلى طردك.' },
  'faq.title': { fr: 'Questions fréquentes', ar: 'الأسئلة الشائعة' },
  'faq.q1': { fr: 'Comment payer ma commande ?', ar: 'كيف أدفع ثمن طلبي؟' },
  'faq.a1': { fr: 'En espèces, à la livraison. Vous ne payez rien en ligne.', ar: 'نقداً عند الاستلام. لا تدفع أي شيء عبر الإنترنت.' },
  'faq.q2': { fr: 'Combien coûte la livraison ?', ar: 'كم تكلفة التوصيل؟' },
  'faq.a2': { fr: '{local} DH à {city} et {other} DH dans les autres villes, en {delay}.', ar: '{local} درهم في {city} و{other} درهم في باقي المدن، خلال {delay}.' },
  'faq.q3': { fr: 'Les parfums sont-ils authentiques ?', ar: 'هل العطور أصلية؟' },
  'faq.a3': { fr: 'Oui. Chaque produit est contrôlé avant l\'envoi.', ar: 'نعم. يتم فحص كل منتج قبل الإرسال.' },
  'faq.q4': { fr: 'Puis-je tester avant d\'acheter un grand flacon ?', ar: 'هل يمكنني التجربة قبل شراء قارورة كبيرة؟' },
  'faq.a4': { fr: 'Oui, nos échantillons de 10 ml sont faits pour ça.', ar: 'نعم، عيناتنا بحجم 10 مل مخصصة لذلك.' },
  'footer.rights': { fr: 'Tous droits réservés.', ar: 'جميع الحقوق محفوظة.' },
  'footer.contact': { fr: 'Contact WhatsApp', ar: 'تواصل عبر واتساب' },
  'currency': { fr: 'DH', ar: 'درهم' },
  'loading': { fr: 'Chargement…', ar: 'جارٍ التحميل…' },
  'free': { fr: 'Offerte', ar: 'مجاني' },
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  private doc = inject(DOCUMENT);
  readonly lang = signal<Lang>((localStorage.getItem('am-lang') as Lang) || 'fr');

  constructor() {
    effect(() => {
      const l = this.lang();
      localStorage.setItem('am-lang', l);
      this.doc.documentElement.lang = l;
      this.doc.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
    });
  }

  toggle() { this.lang.update(l => (l === 'fr' ? 'ar' : 'fr')); }

  t(key: string, params: Record<string, string | number> = {}): string {
    const entry = DICT[key];
    let s = entry ? entry[this.lang()] : key;
    for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }

  /** Noms des labels d'un produit, ex. « Homme · Parfums de niche ». */
  labelNames(labels: Label[] | undefined): string {
    return (labels ?? []).map(l => this.pick(l, 'name')).join(' · ');
  }

  /** Choisit le champ FR ou AR d'un objet (ex. pick(p, 'name') → p.nameFr ou p.nameAr). */
  pick(obj: any, field: string): string {
    if (!obj) return '';
    const ar = obj[field + 'Ar'];
    return this.lang() === 'ar' && ar ? ar : obj[field + 'Fr'] ?? '';
  }
}

/** {{ 'clé' | t }} ou {{ 'clé' | t: { n: 3 } }} — impure pour suivre le changement de langue. */
@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private i18n = inject(I18nService);
  transform(key: string, params?: Record<string, string | number>): string { return this.i18n.t(key, params); }
}
