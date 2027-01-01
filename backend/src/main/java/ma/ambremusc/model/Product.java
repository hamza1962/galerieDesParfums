package ma.ambremusc.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

@Entity
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Identifiant lisible pour l'URL (SEO), ex. "ambre-royal". */
    @NotBlank @Column(unique = true, nullable = false)
    private String slug;

    @NotBlank private String nameFr;
    @NotBlank private String nameAr;
    /** Ancienne marque en texte libre, reprise automatiquement dans « maison » au démarrage. */
    @com.fasterxml.jackson.annotation.JsonIgnore
    @Column(name = "brand") private String legacyBrand;

    @ManyToOne(fetch = FetchType.EAGER) private Maison maison;

    @Column(length = 2000) private String descriptionFr;
    @Column(length = 2000) private String descriptionAr;

    /** Notes olfactives, séparées par des virgules. */
    private String topNotes;
    private String heartNotes;
    private String baseNotes;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "product_label",
            joinColumns = @JoinColumn(name = "product_id"), inverseJoinColumns = @JoinColumn(name = "label_id"))
    @OrderBy("sortOrder asc, id asc")
    @org.hibernate.annotations.BatchSize(size = 50)
    private java.util.Set<Label> labels = new java.util.LinkedHashSet<>();

    /** Capacités disponibles en décante ; vide si le parfum n'est vendu qu'en flacon. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_decant", joinColumns = @JoinColumn(name = "product_id"))
    @OrderBy("volumeMl asc")
    @org.hibernate.annotations.BatchSize(size = 50)
    private java.util.Set<Decant> decants = new java.util.LinkedHashSet<>();

    /** Anciens champs « catégorie » et « genre », convertis en labels au démarrage. */
    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "category_id") private Label legacyCategory;
    @com.fasterxml.jackson.annotation.JsonIgnore
    @Enumerated(EnumType.STRING) @Column(name = "gender") private Gender legacyGender;

    @NotNull @DecimalMin("0.0") private BigDecimal price;
    @DecimalMin("0.0") private BigDecimal oldPrice;
    private Integer volumeMl;
    @Min(0) private int stock;
    private String imageUrl;
    /** Couleur du flacon dessiné quand il n'y a pas de photo, ex. "#b8860b". */
    private String accentColor;
    private boolean featured;
    private boolean active = true;
    /** Proposé dans les packs Generic. Se gère dans l'onglet « Parfums Generic » de l'admin. */
    @org.hibernate.annotations.ColumnDefault("false") @Column(nullable = false) private boolean generic;
    /** Parfum créé directement dans « Parfums Generic » (marque, nom, sexe) : absent des produits et jamais vendu seul. */
    @org.hibernate.annotations.ColumnDefault("false") @Column(nullable = false) private boolean genericOnly;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getNameFr() { return nameFr; }
    public void setNameFr(String nameFr) { this.nameFr = nameFr; }
    public String getNameAr() { return nameAr; }
    public void setNameAr(String nameAr) { this.nameAr = nameAr; }
    public String getLegacyBrand() { return legacyBrand; }
    public void setLegacyBrand(String legacyBrand) { this.legacyBrand = legacyBrand; }
    public Maison getMaison() { return maison; }
    public void setMaison(Maison maison) { this.maison = maison; }
    public String getDescriptionFr() { return descriptionFr; }
    public void setDescriptionFr(String descriptionFr) { this.descriptionFr = descriptionFr; }
    public String getDescriptionAr() { return descriptionAr; }
    public void setDescriptionAr(String descriptionAr) { this.descriptionAr = descriptionAr; }
    public String getTopNotes() { return topNotes; }
    public void setTopNotes(String topNotes) { this.topNotes = topNotes; }
    public String getHeartNotes() { return heartNotes; }
    public void setHeartNotes(String heartNotes) { this.heartNotes = heartNotes; }
    public String getBaseNotes() { return baseNotes; }
    public void setBaseNotes(String baseNotes) { this.baseNotes = baseNotes; }
    public java.util.Set<Label> getLabels() { return labels; }
    public void setLabels(java.util.Set<Label> labels) { this.labels = labels; }
    public java.util.Set<Decant> getDecants() { return decants; }
    public void setDecants(java.util.Set<Decant> decants) { this.decants = decants; }
    public Label getLegacyCategory() { return legacyCategory; }
    public void setLegacyCategory(Label legacyCategory) { this.legacyCategory = legacyCategory; }
    public Gender getLegacyGender() { return legacyGender; }
    public void setLegacyGender(Gender legacyGender) { this.legacyGender = legacyGender; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getOldPrice() { return oldPrice; }
    public void setOldPrice(BigDecimal oldPrice) { this.oldPrice = oldPrice; }
    public Integer getVolumeMl() { return volumeMl; }
    public void setVolumeMl(Integer volumeMl) { this.volumeMl = volumeMl; }
    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public boolean isGeneric() { return generic; }
    public void setGeneric(boolean generic) { this.generic = generic; }
    public boolean isGenericOnly() { return genericOnly; }
    public void setGenericOnly(boolean genericOnly) { this.genericOnly = genericOnly; }
}
