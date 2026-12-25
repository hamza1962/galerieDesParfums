package ma.ambremusc.service;

import ma.ambremusc.model.Maison;
import ma.ambremusc.model.Product;
import ma.ambremusc.repo.MaisonRepository;
import ma.ambremusc.repo.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;

@Service
public class MaisonService {
    private final MaisonRepository maisons;
    private final ProductRepository products;

    public MaisonService(MaisonRepository maisons, ProductRepository products) {
        this.maisons = maisons;
        this.products = products;
    }

    public record ImportResult(int created, int skipped, List<String> createdNames) {}

    /**
     * Importe une liste de maisons, une par ligne, au format « Nom » ou « Nom;Pays »
     * (la virgule et la tabulation marchent aussi). Les maisons déjà présentes sont ignorées.
     */
    @Transactional
    public ImportResult importLines(String text) {
        int skipped = 0;
        List<String> created = new ArrayList<>();
        for (String raw : text.split("\\R")) {
            String line = raw.strip();
            if (line.isEmpty() || line.startsWith("#")) continue;
            String[] parts = line.split("[;\\t,]", 2);
            String name = parts[0].strip();
            String country = parts.length > 1 ? parts[1].strip() : null;
            if (name.isEmpty() || name.length() > 80) { skipped++; continue; }
            if (maisons.findByNameIgnoreCase(name).isPresent()) { skipped++; continue; }
            maisons.save(new Maison(uniqueSlug(name), name, country == null || country.isEmpty() ? null : country));
            created.add(name);
        }
        return new ImportResult(created.size(), skipped, created);
    }

    /** Retrouve une maison par son nom, ou la crée. */
    @Transactional
    public Maison findOrCreate(String name) {
        return maisons.findByNameIgnoreCase(name.strip())
                .orElseGet(() -> maisons.save(new Maison(uniqueSlug(name), name.strip(), null)));
    }

    /** Reprend l'ancienne marque en texte libre des produits et la rattache à une maison. */
    @Transactional
    public int migrateLegacyBrands() {
        int n = 0;
        for (Product p : products.findByMaisonIsNullAndLegacyBrandIsNotNull()) {
            if (p.getLegacyBrand().isBlank()) continue;
            p.setMaison(findOrCreate(p.getLegacyBrand()));
            n++;
        }
        return n;
    }

    public String uniqueSlug(String name) {
        String base = slugify(name);
        if (base.isEmpty()) base = "maison";
        String slug = base;
        for (int i = 2; maisons.existsBySlug(slug); i++) slug = base + "-" + i;
        return slug;
    }

    public static String slugify(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase()
                .replace("&", " and ").replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
    }
}
