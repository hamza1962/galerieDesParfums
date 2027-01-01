package ma.ambremusc.service;

import ma.ambremusc.model.Label;
import ma.ambremusc.model.Maison;
import ma.ambremusc.model.Product;
import ma.ambremusc.repo.LabelRepository;
import ma.ambremusc.repo.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/** Parfums créés seulement pour les packs Generic : un par un depuis l'admin, ou importés d'une liste. */
@Service
public class GenericCatalogService {
    private final ProductRepository products;
    private final LabelRepository labels;
    private final MaisonService maisonService;

    public GenericCatalogService(ProductRepository products, LabelRepository labels, MaisonService maisonService) {
        this.products = products;
        this.labels = labels;
        this.maisonService = maisonService;
    }

    /** created : nouveaux parfums ; matched : parfums déjà présents, simplement rendus disponibles en generic. */
    public record ImportResult(int created, int matched) {}

    /** Nouveau parfum, disponible dans les packs mais ni affiché en boutique ni vendu seul. */
    public Product blank() {
        Product p = new Product();
        p.setGenericOnly(true);
        p.setGeneric(true);
        p.setActive(false);
        p.setPrice(BigDecimal.ZERO);
        return p;
    }

    public Product save(Product p, Maison maison, String name, Label sexe) {
        p.setNameFr(name);
        p.setNameAr(name);
        p.setMaison(maison);
        p.setLabels(new LinkedHashSet<>(List.of(sexe)));
        if (p.getSlug() == null) p.setSlug(uniqueSlug("generic-" + MaisonService.slugify(maison.getName() + " " + name)));
        return products.save(p);
    }

    private record Line(String sexe, String maison, String name, String alias) {}

    /**
     * Importe une liste, un parfum par ligne : « sexe;marque;nom » ou « sexe;marque;nom;autre nom ».
     * Un parfum déjà présent (même marque et même nom, « EDP » valant « Eau de Parfum ») n'est pas recréé.
     * Le sexe ne distingue deux parfums que si la liste contient ce nom pour plusieurs sexes, ex. 212 VIP.
     */
    @Transactional
    public ImportResult importLines(String text) {
        List<Line> lines = new ArrayList<>();
        for (String raw : text.split("\\R")) {
            if (raw.isBlank() || raw.startsWith("#")) continue;
            String[] c = raw.strip().split(";");
            lines.add(new Line(c[0], c[1], c[2], c.length > 3 ? c[3] : null));
        }
        Map<String, Label> sexes = labels.findAll().stream().filter(Label::isSexe)
                .collect(Collectors.toMap(Label::getSlug, l -> l));
        Map<String, Set<String>> sexesByName = new HashMap<>();
        lines.forEach(l -> sexesByName.computeIfAbsent(key(l.maison(), l.name()), k -> new HashSet<>()).add(l.sexe()));
        Map<String, List<Product>> existing = new HashMap<>();
        for (Product p : products.findAll()) {
            if (p.getMaison() != null) index(existing, p);
        }
        int created = 0, matched = 0;
        for (Line l : lines) {
            Label sexe = Objects.requireNonNull(sexes.get(l.sexe()), () -> "Sexe inconnu : " + l);
            boolean severalSexes = sexesByName.get(key(l.maison(), l.name())).size() > 1;
            List<Product> same = new ArrayList<>(existing.getOrDefault(key(l.maison(), l.name()), List.of()));
            if (l.alias() != null) same.addAll(existing.getOrDefault(key(l.maison(), l.alias()), List.of()));
            if (severalSexes) same.removeIf(p -> !hasLabel(p, sexe));
            if (same.isEmpty()) {
                index(existing, save(blank(), maisonService.findOrCreate(l.maison()), l.name(), sexe));
                created++;
            } else {
                same.forEach(p -> p.setGeneric(true));
                matched++;
            }
        }
        return new ImportResult(created, matched);
    }

    public static boolean hasLabel(Product p, Label label) {
        return p.getLabels().stream().anyMatch(l -> l.getId().equals(label.getId()));
    }

    private static void index(Map<String, List<Product>> map, Product p) {
        map.computeIfAbsent(key(p.getMaison().getName(), p.getNameFr()), k -> new ArrayList<>()).add(p);
    }

    /** Comparaison sans accents, majuscules ni ponctuation. */
    private static String key(String maison, String name) {
        return MaisonService.slugify(maison) + "|" + MaisonService.slugify(name)
                .replace("eau-de-parfum", "edp").replace("eau-de-toilette", "edt");
    }

    private String uniqueSlug(String base) {
        String slug = base;
        for (int i = 2; products.existsBySlug(slug); i++) slug = base + "-" + i;
        return slug;
    }
}
