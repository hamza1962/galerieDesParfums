package ma.ambremusc.web.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record OrderRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Pattern(regexp = "^(\\+212|0)\\s*[5-7](\\s*\\d){8}$", message = "Numéro marocain invalide") String phone,
        @NotBlank @Size(max = 80) String city,
        @NotBlank @Size(max = 300) String address,
        @Size(max = 1000) String note,
        @Size(max = 40) String promoCode,
        @NotEmpty @Size(max = 30) @Valid List<Line> items) {

    /** decantMl : capacité de la décante, ou null pour un flacon entier. */
    public record Line(@NotNull Long productId, @Min(1) @Max(20) int quantity, Integer decantMl) {}
}
