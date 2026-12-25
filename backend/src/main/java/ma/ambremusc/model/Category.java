package ma.ambremusc.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

/** Catégorie du catalogue, gérée depuis l'admin. */
@Entity
public class Category {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @NotBlank @Column(unique = true, nullable = false) private String slug;
    @NotBlank private String nameFr;
    @NotBlank private String nameAr;
    private int sortOrder;

    public Category() {}
    public Category(String slug, String nameFr, String nameAr, int sortOrder) {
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
}
