package ma.ambremusc.web;

import jakarta.validation.Valid;
import ma.ambremusc.model.*;
import ma.ambremusc.repo.*;
import ma.ambremusc.service.MaisonService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Map;

/** API d'administration (jeton Bearer obtenu via /api/auth/login, rôle ADMIN). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final ProductRepository products;
    private final CategoryRepository categories;
    private final PromoRepository promos;
    private final OrderRepository orders;
    private final MaisonRepository maisons;
    private final MaisonService maisonService;

    public AdminController(ProductRepository products, CategoryRepository categories,
                           PromoRepository promos, OrderRepository orders,
                           MaisonRepository maisons, MaisonService maisonService) {
        this.maisons = maisons;
        this.maisonService = maisonService;
        this.products = products;
        this.categories = categories;
        this.promos = promos;
        this.orders = orders;
    }

    @GetMapping("/me")
    public Map<String, Boolean> me() { return Map.of("ok", true); }

    // ---- Produits ----
    @GetMapping("/products")
    public List<Product> allProducts() { return products.findAll(); }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@Valid @RequestBody Product p) {
        if (products.existsBySlug(p.getSlug())) throw conflict("Ce slug est déjà utilisé");
        p.setId(null);
        p.setCategory(resolveCategory(p));
        p.setMaison(resolveMaison(p));
        return products.save(p);
    }

    @PutMapping("/products/{id}")
    public Product updateProduct(@PathVariable Long id, @Valid @RequestBody Product p) {
        if (!products.existsById(id)) throw notFound();
        p.setId(id);
        p.setLegacyBrand(null); // la maison choisie dans l'admin remplace l'ancienne marque texte
        p.setCategory(resolveCategory(p));
        p.setMaison(resolveMaison(p));
        return products.save(p);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) { products.deleteById(id); }

    // ---- Catégories ----
    @GetMapping("/categories")
    public List<Category> allCategories() { return categories.findAllByOrderBySortOrderAscIdAsc(); }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public Category createCategory(@Valid @RequestBody Category c) {
        if (categories.existsBySlug(c.getSlug())) throw conflict("Ce slug est déjà utilisé");
        c.setId(null);
        return categories.save(c);
    }

    @PutMapping("/categories/{id}")
    public Category updateCategory(@PathVariable Long id, @Valid @RequestBody Category c) {
        if (!categories.existsById(id)) throw notFound();
        c.setId(id);
        return categories.save(c);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) {
        if (products.countByCategoryId(id) > 0) throw conflict("Cette catégorie contient encore des produits");
        categories.deleteById(id);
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
        if (products.countByMaisonId(id) > 0) throw conflict("Cette maison est utilisée par des produits");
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
        CustomerOrder o = orders.findById(id).orElseThrow(this::notFound);
        if (body.get("status") == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Statut manquant");
        o.setStatus(body.get("status"));
        return orders.save(o);
    }

    private Category resolveCategory(Product p) {
        if (p.getCategory() == null || p.getCategory().getId() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Catégorie obligatoire");
        return categories.findById(p.getCategory().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Catégorie inconnue"));
    }

    private Maison resolveMaison(Product p) {
        if (p.getMaison() == null || p.getMaison().getId() == null) return null;
        return maisons.findById(p.getMaison().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Maison inconnue"));
    }

    private ResponseStatusException notFound() { return new ResponseStatusException(HttpStatus.NOT_FOUND); }
    private ResponseStatusException conflict(String msg) { return new ResponseStatusException(HttpStatus.CONFLICT, msg); }
}
