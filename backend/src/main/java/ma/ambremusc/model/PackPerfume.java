package ma.ambremusc.model;

import jakarta.persistence.Embeddable;

/** Parfum choisi par le client dans un pack Generic (nom, maison et sexe figés à la commande). */
@Embeddable
public record PackPerfume(Long productId, String name, String maison, String sexe, Integer quantity) {}
