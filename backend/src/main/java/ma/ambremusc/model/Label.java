package ma.ambremusc.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

/**
 * Label du catalogue (ex. « Homme », « Parfums de niche »), géré depuis l'admin.
 * Un produit peut en porter plusieurs. La table garde son ancien nom pour conserver les catégories déjà saisies.
 */
@Entity
@Table(name = "category")
public class Label {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @NotBlank @Column(unique = true, nullable = false) private String slug;
    @NotBlank private String nameFr;
    @NotBlank private String nameAr;
    private int sortOrder;
    /** Vrai pour Homme, Femme et Unisexe : chaque produit porte exactement un de ces labels. */
    @org.hibernate.annotations.ColumnDefault("false") @Column(nullable = false) private boolean sexe;
    /** Vrai pour le label « Décante », posé automatiquement sur les produits disponibles en décante. */
    @org.hibernate.annotations.ColumnDefault("false") @Column(nullable = false) private boolean decante;

    public Label() {}
    public Label(String slug, String nameFr, String nameAr, int sortOrder) {
        this.slug = slug; this.nameFr = nameFr; this.nameAr = nameAr; this.sortOrder = sortOrder;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getNameFr() { return nameFr; }
    public void setNameFr(String nameFr) { this.nameFr = nameFr; }
    public String getNameAr() { return nameAr; }
    public void setNameAr(String nameAr) { this.nameAr = nameAr; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public boolean isSexe() { return sexe; }
    public void setSexe(boolean sexe) { this.sexe = sexe; }
    public boolean isDecante() { return decante; }
    public void setDecante(boolean decante) { this.decante = decante; }
}
