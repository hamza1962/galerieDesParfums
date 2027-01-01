package ma.ambremusc.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

/** Pack Generic créé par l'admin : le client y met ses parfums, tous dans la même contenance. */
@Entity
public class GenericPack {
    public static final int MAX_PERFUMES = 50;

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    /** Nombre de parfums à choisir. */
    @Min(1) @Max(MAX_PERFUMES) private int perfumeCount;
    /** Contenance de chaque parfum du pack, en ml. */
    @Min(1) @Max(1000) private int volumeMl;
    /** Prix du pack entier. */
    @NotNull @DecimalMin("0.01") private BigDecimal price;
    private boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public int getPerfumeCount() { return perfumeCount; }
    public void setPerfumeCount(int perfumeCount) { this.perfumeCount = perfumeCount; }
    public int getVolumeMl() { return volumeMl; }
    public void setVolumeMl(int volumeMl) { this.volumeMl = volumeMl; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
