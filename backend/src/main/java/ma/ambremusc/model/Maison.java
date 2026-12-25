package ma.ambremusc.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Maison de parfum (Dior, Lattafa…). Chaque produit peut être rattaché à une maison. */
@Entity
public class Maison {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(unique = true, nullable = false) private String slug;
    @NotBlank @Size(max = 80) @Column(unique = true, nullable = false) private String name;
    @Size(max = 60) private String country;

    public Maison() {}
    public Maison(String slug, String name, String country) { this.slug = slug; this.name = name; this.country = country; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name == null ? null : name.trim(); }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
}
