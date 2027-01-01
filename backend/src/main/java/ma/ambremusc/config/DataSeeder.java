package ma.ambremusc.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import ma.ambremusc.model.*;
import ma.ambremusc.repo.LabelRepository;
import ma.ambremusc.repo.ProductRepository;
import ma.ambremusc.repo.AppSettingRepository;
import ma.ambremusc.repo.MaisonRepository;
import ma.ambremusc.model.AppSetting;
import ma.ambremusc.repo.PromoRepository;
import ma.ambremusc.service.GenericCatalogService;
import ma.ambremusc.service.LabelService;
import ma.ambremusc.service.MaisonService;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Catalogue de départ (catalogue.json), inséré seulement si la base est vide. */
@Component
public class DataSeeder implements CommandLineRunner {
    private final LabelRepository labels;
    private final ProductRepository products;
    private final PromoRepository promos;
    private final MaisonRepository maisons;
    private final MaisonService maisonService;
    private final AppSettingRepository settings;
    private final LabelService labelService;
    private final GenericCatalogService genericCatalog;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private static final String LABELS_KEY = "labels-version";
    private static final String GENERIC_KEY = "generic-perfumes-version";
    private static final String CATALOG_KEY = "maison-catalog-version";

    public DataSeeder(LabelRepository labels, ProductRepository products, PromoRepository promos,
                      MaisonRepository maisons, MaisonService maisonService, AppSettingRepository settings,
                      LabelService labelService, GenericCatalogService genericCatalog,
                      JdbcTemplate jdbc, ObjectMapper json) {
        this.genericCatalog = genericCatalog;
        this.json = json;
        this.labelService = labelService; this.jdbc = jdbc;
        this.labels = labels; this.products = products; this.promos = promos;
        this.maisons = maisons; this.maisonService = maisonService; this.settings = settings;
    }

    @Override
    public void run(String... args) {
        prepareCatalogue();
        // Parfums Generic du catalogue papier : importés une seule fois, ceux supprimés ensuite ne reviennent pas.
        if (!settings.existsById(GENERIC_KEY)) {
            var result = genericCatalog.importLines(readText("parfums-generic.txt"));
            settings.save(new AppSetting(GENERIC_KEY, "1"));
            LoggerFactory.getLogger(DataSeeder.class).info("Parfums Generic : {} ajoutés, {} déjà présents",
                    result.created(), result.matched());
        }
    }

    private static String readText(String file) {
        try (InputStream in = new ClassPathResource(file).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException(file + " illisible", e);
        }
    }

    private void prepareCatalogue() {
        // Liste des maisons connues : les maisons manquantes sont ajoutées une fois par version de la liste.
        int done = settings.findById(CATALOG_KEY).map(s -> Integer.parseInt(s.getValue())).orElse(0);
        if (done < MaisonCatalog.VERSION) {
            maisonService.importLines(MaisonCatalog.DEFAULT);
            settings.save(new AppSetting(CATALOG_KEY, String.valueOf(MaisonCatalog.VERSION)));
        }
        // Produits créés avant l'ajout des maisons : leur marque texte devient une maison.
        maisonService.migrateLegacyBrands();
        if (labels.count() > 0) {
            // Chaque étape de mise à jour des labels n'est faite qu'une fois.
            int version = settings.findById(LABELS_KEY).map(s -> Integer.parseInt(s.getValue())).orElse(0);
            if (version < 1) { // ancienne catégorie unique → labels
                jdbc.execute("alter table product alter column category_id drop not null");
                labelService.convertLegacyProducts();
            }
            if (version < 2) { // Homme, Femme, Unisexe : labels de sexe
                labelService.markSexeLabels();
            }
            if (version < 3) { // label « Décante »
                labelService.createDecanteLabel();
                settings.save(new AppSetting(LABELS_KEY, "3"));
            }
            return;
        }
        settings.save(new AppSetting(LABELS_KEY, "3"));
        labels.save(new Label("createurs", "Parfums de créateurs", "عطور المصممين", 1));
        labels.save(new Label("orientaux", "Parfums orientaux", "عطور شرقية", 2));
        labels.save(new Label("parfums-de-niche", "Parfums de niche", "عطور النيش", 3));
        labels.save(new Label("bakhour", "Bakhour et encens", "بخور", 4));
        sexe(new Label("homme", "Homme", "رجالي", 6));
        sexe(new Label("femme", "Femme", "نسائي", 7));
        sexe(new Label("unisexe", "Unisexe", "للجنسين", 8));
        labelService.createDecanteLabel();
        importCatalogue();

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

    private void sexe(Label l) { l.setSexe(true); labels.save(l); }

    /** Une ligne de catalogue.json. Prix relevés dans des boutiques marocaines, à ajuster dans l'admin. */
    record Item(String slug, String nameFr, String nameAr, String maison, List<String> labels, Integer volumeMl,
                BigDecimal price, BigDecimal oldPrice, int stock, String color, String topNotes, String heartNotes,
                String baseNotes, String descriptionFr, String descriptionAr, Map<Integer, BigDecimal> decants,
                boolean featured) {}

    private void importCatalogue() {
        List<Item> items;
        try (InputStream in = new ClassPathResource("catalogue.json").getInputStream()) {
            items = json.readValue(in, new TypeReference<List<Item>>() {});
        } catch (IOException e) {
            throw new UncheckedIOException("catalogue.json illisible", e);
        }
        Map<String, Label> bySlug = labels.findAll().stream().collect(Collectors.toMap(Label::getSlug, l -> l));
        for (Item i : items) {
            Set<Label> set = new LinkedHashSet<>();
            for (String slug : i.labels()) {
                Label label = bySlug.get(slug);
                if (label == null) throw new IllegalStateException("Label inconnu dans catalogue.json : " + slug);
                set.add(label);
            }
            if (!i.decants().isEmpty()) bySlug.values().stream().filter(Label::isDecante).forEach(set::add);
            Product p = new Product();
            p.setSlug(i.slug()); p.setNameFr(i.nameFr()); p.setNameAr(i.nameAr());
            p.setMaison(maisonService.findOrCreate(i.maison())); p.setLabels(set);
            p.setDescriptionFr(i.descriptionFr()); p.setDescriptionAr(i.descriptionAr());
            p.setTopNotes(i.topNotes()); p.setHeartNotes(i.heartNotes()); p.setBaseNotes(i.baseNotes());
            p.setPrice(i.price()); p.setOldPrice(i.oldPrice()); p.setVolumeMl(i.volumeMl());
            p.setStock(i.stock()); p.setFeatured(i.featured());
            p.setDecants(i.decants().entrySet().stream().map(d -> new Decant(d.getKey(), d.getValue()))
                    .collect(Collectors.toCollection(LinkedHashSet::new)));
            // Sans photo, le site dessine un flacon de cette couleur. Les vraies photos s'ajoutent dans l'admin.
            p.setAccentColor(i.color());
            products.save(p);
        }
    }
}
