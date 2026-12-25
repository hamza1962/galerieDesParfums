package ma.ambremusc.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Code promo saisi au moment de la commande. */
@Entity
public class Promo {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @NotBlank @Column(unique = true, nullable = false) private String code;
    private String descriptionFr;
    private String descriptionAr;
    @NotNull @Enumerated(EnumType.STRING) private PromoType type = PromoType.PERCENT;
    @NotNull @DecimalMin("0.0") private BigDecimal amount;
    @DecimalMin("0.0") private BigDecimal minSubtotal = BigDecimal.ZERO;
    private LocalDate startsAt;
    private LocalDate endsAt;
    /** Nombre max d'utilisations (vide = illimité). */
    private Integer maxUses;
    private int usedCount;
    private boolean active = true;

    public boolean isUsableOn(LocalDate day) {
        return active
                && (startsAt == null || !day.isBefore(startsAt))
                && (endsAt == null || !day.isAfter(endsAt))
                && (maxUses == null || usedCount < maxUses);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code == null ? null : code.trim().toUpperCase(); }
    public String getDescriptionFr() { return descriptionFr; }
    public void setDescriptionFr(String descriptionFr) { this.descriptionFr = descriptionFr; }
    public String getDescriptionAr() { return descriptionAr; }
    public void setDescriptionAr(String descriptionAr) { this.descriptionAr = descriptionAr; }
    public PromoType getType() { return type; }
    public void setType(PromoType type) { this.type = type; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public BigDecimal getMinSubtotal() { return minSubtotal; }
    public void setMinSubtotal(BigDecimal minSubtotal) { this.minSubtotal = minSubtotal; }
    public LocalDate getStartsAt() { return startsAt; }
    public void setStartsAt(LocalDate startsAt) { this.startsAt = startsAt; }
    public LocalDate getEndsAt() { return endsAt; }
    public void setEndsAt(LocalDate endsAt) { this.endsAt = endsAt; }
    public Integer getMaxUses() { return maxUses; }
    public void setMaxUses(Integer maxUses) { this.maxUses = maxUses; }
    public int getUsedCount() { return usedCount; }
    public void setUsedCount(int usedCount) { this.usedCount = usedCount; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
