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

    @NotNull @ManyToOne(fetch = FetchType.EAGER, optional = false) private Category category;
    @Enumerated(EnumType.STRING) private Gender gender = Gender.MIXTE;

    @NotNull @DecimalMin("0.0") private BigDecimal price;
    @DecimalMin("0.0") private BigDecimal oldPrice;
    private Integer volumeMl;
    @Min(0) private int stock;
    private String imageUrl;
    /** Couleur du flacon dessiné quand il n'y a pas de photo, ex. "#b8860b". */
    private String accentColor;
    private boolean featured;
    private boolean active = true;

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
    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }
    public Gender getGender() { return gender; }
    public void setGender(Gender gender) { this.gender = gender; }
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
}
