package ma.ambremusc.web.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import ma.ambremusc.model.GenericPack;
import java.util.List;

public record OrderRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Pattern(regexp = "^(\\+212|0)\\s*[5-7](\\s*\\d){8}$", message = "Numéro marocain invalide") String phone,
        @NotBlank @Size(max = 80) String city,
        @NotBlank @Size(max = 300) String address,
        @Size(max = 1000) String note,
        @Size(max = 40) String promoCode,
        @NotEmpty @Size(max = 30) @Valid List<Line> items) {

    /**
     * Un produit (productId, avec decantMl pour une décante) ou un pack Generic
     * (packId, avec un perfumeIds par parfum choisi ; un même parfum peut être répété).
     */
    public record Line(Long productId, @Min(1) @Max(20) int quantity, Integer decantMl,
                       Long packId, @Size(max = GenericPack.MAX_PERFUMES) List<@NotNull Long> perfumeIds) {

        @AssertTrue(message = "Indiquez un produit ou un pack")
        public boolean isProductOrPack() { return (productId == null) != (packId == null); }
    }
}
