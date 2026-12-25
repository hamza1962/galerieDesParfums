package ma.ambremusc.config;

import ma.ambremusc.model.*;
import ma.ambremusc.repo.CategoryRepository;
import ma.ambremusc.repo.ProductRepository;
import ma.ambremusc.repo.AppSettingRepository;
import ma.ambremusc.repo.MaisonRepository;
import ma.ambremusc.model.AppSetting;
import ma.ambremusc.repo.PromoRepository;
import ma.ambremusc.service.MaisonService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Données de démonstration, insérées seulement si la base est vide. */
@Component
public class DataSeeder implements CommandLineRunner {
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final PromoRepository promos;
    private final MaisonRepository maisons;
    private final MaisonService maisonService;
    private final AppSettingRepository settings;
    private static final String CATALOG_KEY = "maison-catalog-version";

    public DataSeeder(CategoryRepository categories, ProductRepository products, PromoRepository promos,
                      MaisonRepository maisons, MaisonService maisonService, AppSettingRepository settings) {
        this.categories = categories; this.products = products; this.promos = promos;
        this.maisons = maisons; this.maisonService = maisonService; this.settings = settings;
    }

    @Override
    public void run(String... args) {
        // Liste des maisons connues : les maisons manquantes sont ajoutées une fois par version de la liste.
        int done = settings.findById(CATALOG_KEY).map(s -> Integer.parseInt(s.getValue())).orElse(0);
        if (done < MaisonCatalog.VERSION) {
            maisonService.importLines(MaisonCatalog.DEFAULT);
            settings.save(new AppSetting(CATALOG_KEY, String.valueOf(MaisonCatalog.VERSION)));
        }
        // Produits créés avant l'ajout des maisons : leur marque texte devient une maison.
        maisonService.migrateLegacyBrands();
        if (categories.count() > 0) return;
        Category designer = categories.save(new Category("createurs", "Parfums de créateurs", "عطور المصممين", 1));
        Category oriental = categories.save(new Category("orientaux", "Parfums orientaux", "عطور شرقية", 2));
        Category samples = categories.save(new Category("echantillons", "Échantillons 10 ml", "عينات 10 مل", 3));
        Category bakhour = categories.save(new Category("bakhour", "Bakhour et encens", "بخور", 4));
        categories.save(new Category("soins", "Soins et cosmétiques", "العناية ومستحضرات التجميل", 5));

        add("ambre-imperial", "Ambre Impérial", "عنبر إمبراطوري", "Maison Nour", oriental, Gender.MIXTE,
            "Un ambre chaud et enveloppant, adouci par la vanille et relevé d'une pointe de safran.",
            "عنبر دافئ وناعم مع لمسة من الفانيليا والزعفران.",
            "Safran, Bergamote", "Ambre, Rose de Damas", "Vanille, Bois de santal", "390", "450", 100, 25, true, "#a51cbf");
        add("oud-majlis", "Oud Majlis", "عود المجلس", "Maison Nour", oriental, Gender.HOMME,
            "Un oud boisé et fumé, pensé pour les soirées.", "عود خشبي ومدخن مثالي للسهرات.",
            "Cardamome, Poivre rose", "Oud, Cuir", "Patchouli, Musc", "520", null, 100, 12, true, "#4a0a5e");
        add("fleur-de-medina", "Fleur de Médina", "زهرة المدينة", "Atelier Saba", designer, Gender.FEMME,
            "Un bouquet de fleur d'oranger et de jasmin, lumineux et élégant.", "باقة من زهر البرتقال والياسمين، مشرقة وأنيقة.",
            "Néroli, Mandarine", "Fleur d'oranger, Jasmin", "Musc blanc", "640", "720", 90, 18, true, "#e7a6d9");
        add("cedre-atlas", "Cèdre de l'Atlas", "أرز الأطلس", "Atelier Saba", designer, Gender.HOMME,
            "Frais et boisé, inspiré des forêts de cèdres du Moyen Atlas.", "منعش وخشبي، مستوحى من غابات الأرز في الأطلس المتوسط.",
            "Citron, Menthe", "Cèdre, Lavande", "Vétiver, Ambre gris", "580", null, 100, 20, false, "#6d4c9f");
        add("musc-blanc-soie", "Musc Blanc Soie", "مسك أبيض حريري", "Maison Nour", oriental, Gender.FEMME,
            "Un musc propre et doux, comme une peau sortie du hammam.", "مسك نظيف وناعم كبشرة خارجة من الحمام.",
            "Aldéhydes, Poire", "Musc blanc, Iris", "Bois de cachemire", "290", null, 50, 40, false, "#e4d6ec");
        add("echantillon-ambre-imperial", "Échantillon Ambre Impérial", "عينة عنبر إمبراطوري", "Maison Nour", samples, Gender.MIXTE,
            "Le format 10 ml pour découvrir Ambre Impérial.", "حجم 10 مل لاكتشاف عنبر إمبراطوري.",
            "Safran", "Ambre", "Vanille", "60", null, 10, 100, false, "#a51cbf");
        add("echantillon-oud-majlis", "Échantillon Oud Majlis", "عينة عود المجلس", "Maison Nour", samples, Gender.HOMME,
            "Le format 10 ml pour découvrir Oud Majlis.", "حجم 10 مل لاكتشاف عود المجلس.",
            "Cardamome", "Oud", "Musc", "75", null, 10, 100, false, "#4a0a5e");
        add("bakhour-dar", "Bakhour Dar", "بخور الدار", "Atelier Saba", bakhour, Gender.MIXTE,
            "Copeaux de bois parfumés pour embaumer la maison.", "رقائق خشب معطرة لتعطير البيت.",
            "Rose", "Oud", "Ambre", "120", "150", null, 30, true, "#7b1f6a");

        Promo welcome = new Promo();
        welcome.setCode("BIENVENUE10");
        welcome.setDescriptionFr("10 % sur votre première commande");
        welcome.setDescriptionAr("خصم 10% على طلبك الأول");
        welcome.setType(PromoType.PERCENT);
        welcome.setAmount(new BigDecimal("10"));
        welcome.setMinSubtotal(new BigDecimal("200"));
        welcome.setEndsAt(LocalDate.now().plusMonths(6));
        promos.save(welcome);
    }

    private void add(String slug, String fr, String ar, String brand, Category c, Gender g, String dFr, String dAr,
                     String top, String heart, String base, String price, String old, Integer ml, int stock,
                     boolean featured, String color) {
        Product p = new Product();
        p.setSlug(slug); p.setNameFr(fr); p.setNameAr(ar); p.setMaison(maisonService.findOrCreate(brand)); p.setCategory(c); p.setGender(g);
        p.setDescriptionFr(dFr); p.setDescriptionAr(dAr);
        p.setTopNotes(top); p.setHeartNotes(heart); p.setBaseNotes(base);
        p.setPrice(new BigDecimal(price)); p.setOldPrice(old == null ? null : new BigDecimal(old));
        p.setVolumeMl(ml); p.setStock(stock); p.setFeatured(featured);
        // Pas de photo en démo : le site affiche un flacon dessiné de cette couleur. Ajouter de vraies photos dans l'admin.
        p.setAccentColor(color);
        products.save(p);
    }
}
