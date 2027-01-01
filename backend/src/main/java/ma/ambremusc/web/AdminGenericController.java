package ma.ambremusc.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import ma.ambremusc.model.GenericPack;
import ma.ambremusc.model.Label;
import ma.ambremusc.model.Product;
import ma.ambremusc.repo.GenericPackRepository;
import ma.ambremusc.repo.LabelRepository;
import ma.ambremusc.repo.ProductRepository;
import ma.ambremusc.service.GenericCatalogService;
import ma.ambremusc.service.MaisonService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

/** Module Generic de l'admin : les packs, et les parfums que le client peut y mettre. */
@RestController
@RequestMapping("/api/admin/generic")
public class AdminGenericController {
    private final GenericPackRepository packs;
    private final ProductRepository products;
    private final LabelRepository labels;
    private final MaisonService maisonService;
    private final GenericCatalogService catalog;

    public AdminGenericController(GenericPackRepository packs, ProductRepository products,
                                  LabelRepository labels, MaisonService maisonService,
                                  GenericCatalogService catalog) {
        this.catalog = catalog;
        this.labels = labels;
        this.maisonService = maisonService;
        this.packs = packs;
        this.products = products;
    }

    @GetMapping("/packs")
    public List<GenericPack> allPacks() { return packs.findAllByOrderByPerfumeCountAscVolumeMlAsc(); }

    @PostMapping("/packs")
    @ResponseStatus(HttpStatus.CREATED)
    public GenericPack createPack(@Valid @RequestBody GenericPack pack) {
        pack.setId(null);
        return save(pack);
    }

    @PutMapping("/packs/{id}")
    public GenericPack updatePack(@PathVariable Long id, @Valid @RequestBody GenericPack pack) {
        if (!packs.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        pack.setId(id);
        return save(pack);
    }

    /** Les commandes gardent leur propre copie du pack : elles ne changent pas. */
    @DeleteMapping("/packs/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePack(@PathVariable Long id) { packs.deleteById(id); }

    /** Tout le catalogue, et les parfums créés seulement pour les packs. */
    @GetMapping("/perfumes")
    public List<Product> allPerfumes() { return products.findAll(); }

    /** Parfum hors catalogue : marque (créée si elle n'existe pas), nom et sexe suffisent. */
    public record PerfumeRequest(@NotBlank @Size(max = 80) String maison, @NotBlank @Size(max = 200) String name,
                                 @NotNull Long sexeId) {}

    @PostMapping("/perfumes")
    @ResponseStatus(HttpStatus.CREATED)
    public Product createPerfume(@Valid @RequestBody PerfumeRequest body) {
        return savePerfume(catalog.blank(), body);
    }

    @PutMapping("/perfumes/{id}")
    public Product updatePerfume(@PathVariable Long id, @Valid @RequestBody PerfumeRequest body) {
        return savePerfume(genericOnly(id), body);
    }

    /** Les produits du catalogue se suppriment dans « Produits ». */
    @DeleteMapping("/perfumes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePerfume(@PathVariable Long id) { products.delete(genericOnly(id)); }

    public record Availability(@NotEmpty List<@NotNull Long> ids, boolean available) {}

    /** Ajoute des parfums du catalogue à la sélection Generic, ou les en retire. */
    @PutMapping("/perfumes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setAvailability(@Valid @RequestBody Availability body) {
        List<Product> found = products.findAllById(body.ids());
        found.forEach(p -> p.setGeneric(body.available()));
        products.saveAll(found);
    }

    private Product genericOnly(Long id) {
        return products.findById(id).filter(Product::isGenericOnly)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private Product savePerfume(Product p, PerfumeRequest body) {
        String name = body.name().strip(), maison = body.maison().strip();
        Label sexe = labels.findById(body.sexeId()).filter(Label::isSexe)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choisissez le sexe : Homme, Femme ou Unisexe"));
        // Un même nom peut exister pour homme et pour femme, ex. 212 VIP.
        products.findByNameFrIgnoreCaseAndMaisonNameIgnoreCase(name, maison).stream()
                .filter(o -> !o.getId().equals(p.getId()) && GenericCatalogService.hasLabel(o, sexe))
                .findFirst().ifPresent(o -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce parfum existe déjà : cochez-le dans la liste");
                });
        return catalog.save(p, maisonService.findOrCreate(maison), name, sexe);
    }

    private GenericPack save(GenericPack pack) {
        packs.findFirstByPerfumeCountAndVolumeMl(pack.getPerfumeCount(), pack.getVolumeMl())
                .filter(o -> !o.getId().equals(pack.getId()))
                .ifPresent(o -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Un pack avec ce nombre de parfums et cette contenance existe déjà");
                });
        return packs.save(pack);
    }
}
