package ma.ambremusc.service;

import ma.ambremusc.model.Label;
import ma.ambremusc.model.Product;
import ma.ambremusc.repo.LabelRepository;
import ma.ambremusc.repo.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class LabelService {
    private final LabelRepository labels;
    private final ProductRepository products;

    public LabelService(LabelRepository labels, ProductRepository products) {
        this.labels = labels;
        this.products = products;
    }

    /**
     * Passage des catégories aux labels : chaque produit garde son ancienne catégorie comme label,
     * et son genre (homme, femme, unisexe) devient un second label.
     */
    @Transactional
    public void convertLegacyProducts() {
        Label men = findOrCreate("homme", "Homme", "رجالي");
        Label women = findOrCreate("femme", "Femme", "نسائي");
        Label unisex = findOrCreate("unisexe", "Unisexe", "للجنسين");
        findOrCreate("parfums-de-niche", "Parfums de niche", "عطور النيش");
        for (Product p : products.findAll()) {
            if (p.getLegacyCategory() != null) {
                p.getLabels().add(p.getLegacyCategory());
                p.setLegacyCategory(null);
            }
            if (p.getLegacyGender() != null) {
                p.getLabels().add(switch (p.getLegacyGender()) {
                    case HOMME -> men;
                    case FEMME -> women;
                    case MIXTE -> unisex;
                });
                p.setLegacyGender(null);
            }
        }
    }

    /** Renomme « Mixte » en « Unisexe » et marque les trois labels de sexe. */
    @Transactional
    public void markSexeLabels() {
        if (labels.findBySlug("unisexe").isEmpty()) {
            labels.findBySlug("mixte").ifPresent(l -> { l.setSlug("unisexe"); l.setNameFr("Unisexe"); });
        }
        findOrCreate("homme", "Homme", "رجالي").setSexe(true);
        findOrCreate("femme", "Femme", "نسائي").setSexe(true);
        findOrCreate("unisexe", "Unisexe", "للجنسين").setSexe(true);
    }

    /** Label posé automatiquement sur les produits disponibles en décante. */
    @Transactional
    public void createDecanteLabel() {
        findOrCreate("decante", "Décante", "ديكانت").setDecante(true);
    }

    /**
     * Supprime un label. S'il est attaché à des produits, il faut le demander explicitement (detach) :
     * il est alors retiré de ces produits, qui sont conservés.
     */
    @Transactional
    public void delete(Long id, boolean detach) {
        Label label = labels.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (label.isSexe() || label.isDecante()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Les labels de sexe et le label Décante ne peuvent pas être supprimés");
        }
        List<Product> attached = products.findByLabelsId(id);
        if (!attached.isEmpty() && !detach) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ce label est attaché à " + attached.size() + " produit(s)");
        }
        attached.forEach(p -> p.getLabels().removeIf(l -> l.getId().equals(id)));
        labels.delete(label);
    }

    private Label findOrCreate(String slug, String nameFr, String nameAr) {
        return labels.findBySlug(slug)
                .or(() -> labels.findFirstByNameFrIgnoreCase(nameFr))
                .orElseGet(() -> {
                    int last = labels.findAll().stream().mapToInt(Label::getSortOrder).max().orElse(0);
                    return labels.save(new Label(slug, nameFr, nameAr, last + 1));
                });
    }
}
