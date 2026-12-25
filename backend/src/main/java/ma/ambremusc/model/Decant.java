package ma.ambremusc.model;

import jakarta.persistence.Embeddable;
import java.math.BigDecimal;
import java.util.List;

/** Décante d'un parfum : une capacité vendue à part, avec son propre prix. */
@Embeddable
public record Decant(Integer volumeMl, BigDecimal price) {
    /** Capacités proposées, en ml. */
    public static final List<Integer> VOLUMES = List.of(5, 10, 20);
}
