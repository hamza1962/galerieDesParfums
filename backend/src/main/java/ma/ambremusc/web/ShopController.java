package ma.ambremusc.web;

import jakarta.validation.Valid;
import ma.ambremusc.config.ShopProperties;
import ma.ambremusc.model.GenericPack;
import ma.ambremusc.model.Label;
import ma.ambremusc.model.CustomerOrder;
import ma.ambremusc.model.Product;
import ma.ambremusc.model.Promo;
import ma.ambremusc.repo.GenericPackRepository;
import ma.ambremusc.repo.LabelRepository;
import ma.ambremusc.repo.MaisonRepository;
import ma.ambremusc.repo.ProductRepository;
import ma.ambremusc.service.OrderService;
import ma.ambremusc.service.PromoService;
import ma.ambremusc.web.dto.OrderRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** API publique de la boutique. */
@RestController
@RequestMapping("/api")
public class ShopController {
    private final ProductRepository products;
    private final LabelRepository labels;
    private final MaisonRepository maisons;
    private final GenericPackRepository packs;
    private final OrderService orderService;
    private final PromoService promoService;
    private final ShopProperties shop;

    public ShopController(ProductRepository products, LabelRepository labels, MaisonRepository maisons,
                          GenericPackRepository packs, OrderService orderService, PromoService promoService, ShopProperties shop) {
        this.products = products;
        this.labels = labels;
        this.maisons = maisons;
        this.packs = packs;
        this.orderService = orderService;
        this.promoService = promoService;
        this.shop = shop;
    }

    @GetMapping("/labels")
    public List<Label> labels() { return labels.findAllByOrderBySortOrderAscIdAsc(); }

    /** Maisons ayant des produits en boutique, la plus représentée d'abord. */
    @GetMapping("/maisons")
    public List<MaisonRepository.Usage> maisons() { return maisons.findPublicByUsage(); }

    /** Plusieurs labels possibles (label=homme,parfums-de-niche) : le produit doit les porter tous. */
    @GetMapping("/products")
    public List<Product> list(@RequestParam(required = false) List<String> label,
                              @RequestParam(required = false) String maison,
                              @RequestParam(required = false) String q) {
        Set<String> slugs = label == null ? Set.of()
                : label.stream().map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.toSet());
        return products.search(slugs, slugs.size(), blankToNull(maison), blankToNull(q));
    }

    @GetMapping("/products/{slug}")
    public Product get(@PathVariable String slug) {
        return products.findBySlugAndActiveTrue(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    // ---- Generic : packs à composer ----
    @GetMapping("/generic/packs")
    public List<GenericPack> genericPacks() { return packs.findByActiveTrueOrderByPerfumeCountAscVolumeMlAsc(); }

    /** Parfums que le client peut mettre dans un pack. */
    @GetMapping("/generic/perfumes")
    public List<Product> genericPerfumes() { return products.findByGenericTrueOrderByNameFrAsc(); }

    @GetMapping("/shop-info")
    public ShopProperties info() { return shop; }

    @GetMapping("/delivery-fee")
    public Map<String, Object> fee(@RequestParam String city) {
        return Map.of("city", city, "fee", orderService.deliveryFeeFor(city));
    }

    /** Vérifie un code promo pour le panier courant, sans le consommer. */
    @GetMapping("/promos/check")
    public Map<String, Object> checkPromo(@RequestParam String code, @RequestParam BigDecimal subtotal) {
        Promo p = promoService.validate(code, subtotal);
        Map<String, Object> m = new HashMap<>();
        m.put("code", p.getCode());
        m.put("type", p.getType());
        m.put("amount", p.getAmount());
        m.put("discount", promoService.discountFor(p, subtotal));
        m.put("descriptionFr", p.getDescriptionFr());
        m.put("descriptionAr", p.getDescriptionAr());
        return m;
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> order(@Valid @RequestBody OrderRequest req) {
        CustomerOrder o = orderService.place(req);
        return Map.of("reference", o.getReference(), "subtotal", o.getSubtotal(), "discount", o.getDiscount(),
                "deliveryFee", o.getDeliveryFee(), "total", o.getTotal(), "freeSample", o.isFreeSample());
    }

    private static String blankToNull(String s) { return s == null || s.isBlank() ? null : s.trim(); }
}
