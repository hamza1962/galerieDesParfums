package ma.ambremusc.web;

import jakarta.validation.Valid;
import ma.ambremusc.model.*;
import ma.ambremusc.repo.*;
import ma.ambremusc.service.LabelService;
import ma.ambremusc.service.MaisonService;
import ma.ambremusc.service.OrderService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/** API d'administration (jeton Bearer obtenu via /api/auth/login, rôle ADMIN). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final ProductRepository products;
    private final LabelRepository labels;
    private final PromoRepository promos;
    private final OrderRepository orders;
    private final MaisonRepository maisons;
    private final MaisonService maisonService;
    private final OrderService orderService;
    private final LabelService labelService;

    public AdminController(ProductRepository products, LabelRepository labels,
                           PromoRepository promos, OrderRepository orders,
                           MaisonRepository maisons, MaisonService maisonService,
                           OrderService orderService, LabelService labelService) {
        this.labelService = labelService;
        this.orderService = orderService;
        this.maisons = maisons;
        this.maisonService = maisonService;
        this.products = products;
        this.labels = labels;
        this.promos = promos;
        this.orders = orders;
    }

    @GetMapping("/me")
    public Map<String, Boolean> me() { return Map.of("ok", true); }

    // ---- Produits ----
    @GetMapping("/products")
    public List<Product> allProducts() { return products.findByGenericOnlyFalse(); }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@Valid @RequestBody Product p) {
        if (products.existsBySlug(p.getSlug())) throw conflict("Ce slug est déjà utilisé");
        p.setId(null);
        p.setGenericOnly(false);
        p.setGeneric(false); // se gère dans l'onglet « Parfums Generic »
        p.setDecants(resolveDecants(p));
        p.setLabels(resolveLabels(p));
        p.setMaison(resolveMaison(p));
        return products.save(p);
    }

    @PutMapping("/products/{id}")
    public Product updateProduct(@PathVariable Long id, @Valid @RequestBody Product p) {
        Product existing = products.findById(id).filter(o -> !o.isGenericOnly()).orElseThrow(this::notFound);
        p.setId(id);
        p.setGeneric(existing.isGeneric()); // se gère dans l'onglet « Parfums Generic »
        p.setLegacyBrand(null); // la maison choisie dans l'admin remplace l'ancienne marque texte
        p.setDecants(resolveDecants(p));
        p.setLabels(resolveLabels(p));
        p.setMaison(resolveMaison(p));
        return products.save(p);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) { products.deleteById(id); }

    // ---- Labels ----
    @GetMapping("/labels")
    public List<Label> allLabels() { return labels.findAllByOrderBySortOrderAscIdAsc(); }

    @PostMapping("/labels")
    @ResponseStatus(HttpStatus.CREATED)
    public Label createLabel(@Valid @RequestBody Label l) {
        if (labels.existsBySlug(l.getSlug())) throw conflict("Ce slug est déjà utilisé");
        l.setId(null);
        l.setSexe(false); // Homme, Femme, Unisexe et Décante sont fixes
        l.setDecante(false);
        return labels.save(l);
    }

    @PutMapping("/labels/{id}")
    public Label updateLabel(@PathVariable Long id, @Valid @RequestBody Label l) {
        Label existing = labels.findById(id).orElseThrow(this::notFound);
        l.setId(id);
        l.setSexe(existing.isSexe());
        l.setDecante(existing.isDecante());
        return labels.save(l);
    }

    @DeleteMapping("/labels/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLabel(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean detach) {
        labelService.delete(id, detach);
    }

    // ---- Maisons de parfum ----
    /** Toutes les maisons avec leur nombre de produits, la plus utilisée d'abord. */
    @GetMapping("/maisons")
    public List<MaisonRepository.Usage> allMaisons() { return maisons.findAllByUsage(); }

    @PostMapping("/maisons")
    @ResponseStatus(HttpStatus.CREATED)
    public Maison createMaison(@Valid @RequestBody Maison m) {
        if (maisons.findByNameIgnoreCase(m.getName()).isPresent()) throw conflict("Cette maison existe déjà");
        m.setId(null);
        if (m.getSlug() == null || m.getSlug().isBlank()) m.setSlug(maisonService.uniqueSlug(m.getName()));
        return maisons.save(m);
    }

    @PutMapping("/maisons/{id}")
    public Maison updateMaison(@PathVariable Long id, @Valid @RequestBody Maison m) {
        if (!maisons.existsById(id)) throw notFound();
        maisons.findByNameIgnoreCase(m.getName()).filter(o -> !o.getId().equals(id))
                .ifPresent(o -> { throw conflict("Une autre maison porte déjà ce nom"); });
        m.setId(id);
        return maisons.save(m);
    }

    @DeleteMapping("/maisons/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMaison(@PathVariable Long id) {
        if (products.countByMaisonId(id) > 0) throw conflict("Cette maison est utilisée par des produits ou des parfums Generic");
        maisons.deleteById(id);
    }

    /** Import d'une liste : une maison par ligne, « Nom » ou « Nom;Pays ». */
    @PostMapping(value = "/maisons/import", consumes = "text/plain")
    public MaisonService.ImportResult importMaisons(@RequestBody String text) {
        if (text.length() > 200_000) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Liste trop longue");
        return maisonService.importLines(text);
    }

    // ---- Promos ----
    @GetMapping("/promos")
    public List<Promo> allPromos() { return promos.findAll(); }

    @PostMapping("/promos")
    @ResponseStatus(HttpStatus.CREATED)
    public Promo createPromo(@Valid @RequestBody Promo p) {
        if (promos.existsByCodeIgnoreCase(p.getCode())) throw conflict("Ce code existe déjà");
        p.setId(null);
        p.setUsedCount(0);
        return promos.save(p);
    }

    @PutMapping("/promos/{id}")
    public Promo updatePromo(@PathVariable Long id, @Valid @RequestBody Promo p) {
        Promo existing = promos.findById(id).orElseThrow(this::notFound);
        p.setId(id);
        p.setUsedCount(existing.getUsedCount());
        return promos.save(p);
    }

    @DeleteMapping("/promos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePromo(@PathVariable Long id) { promos.deleteById(id); }

    // ---- Commandes ----
    @GetMapping("/orders")
    public List<CustomerOrder> allOrders() { return orders.findAllByOrderByCreatedAtDesc(); }

    @PatchMapping("/orders/{id}/status")
    public CustomerOrder setStatus(@PathVariable Long id, @RequestBody Map<String, OrderStatus> body) {
        if (body.get("status") == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Statut manquant");
        return orderService.changeStatus(id, body.get("status"));
    }

    private Set<Decant> resolveDecants(Product p) {
        Map<Integer, Decant> byVolume = new TreeMap<>();
        if (p.getDecants() != null) {
            for (Decant d : p.getDecants()) {
                if (d == null || d.volumeMl() == null || !Decant.VOLUMES.contains(d.volumeMl()))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Capacités de décante possibles : 5, 10 ou 20 ml");
                if (d.price() == null || d.price().signum() <= 0)
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indiquez le prix de la décante de " + d.volumeMl() + " ml");
                if (byVolume.put(d.volumeMl(), d) != null)
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La décante de " + d.volumeMl() + " ml est en double");
            }
        }
        return new LinkedHashSet<>(byVolume.values());
    }

    private Set<Label> resolveLabels(Product p) {
        Set<Label> found = new LinkedHashSet<>();
        if (p.getLabels() != null) {
            for (Label l : p.getLabels()) {
                if (l == null || l.getId() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Label inconnu");
                found.add(labels.findById(l.getId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Label inconnu")));
            }
        }
        if (found.stream().filter(Label::isSexe).count() != 1)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choisissez le sexe : Homme, Femme ou Unisexe");
        // « Décante » suit la case à cocher de la fiche, jamais le choix des labels.
        found.removeIf(Label::isDecante);
        if (!p.getDecants().isEmpty()) labels.findFirstByDecanteTrue().ifPresent(found::add);
        return found;
    }

    private Maison resolveMaison(Product p) {
        if (p.getMaison() == null || p.getMaison().getId() == null) return null;
        return maisons.findById(p.getMaison().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maison inconnue"));
    }

    private ResponseStatusException notFound() { return new ResponseStatusException(HttpStatus.NOT_FOUND); }
    private ResponseStatusException conflict(String msg) { return new ResponseStatusException(HttpStatus.CONFLICT, msg); }
}
