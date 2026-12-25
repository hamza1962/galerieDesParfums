package ma.ambremusc.service;

import ma.ambremusc.model.Promo;
import ma.ambremusc.model.PromoType;
import ma.ambremusc.repo.PromoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

@Service
public class PromoService {
    private final PromoRepository promos;

    public PromoService(PromoRepository promos) { this.promos = promos; }

    /** Retourne le code valide pour ce sous-total, ou lève une erreur 400 explicite. */
    public Promo validate(String code, BigDecimal subtotal) {
        Promo p = promos.findByCodeIgnoreCase(code.trim())
                .filter(x -> x.isUsableOn(LocalDate.now()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Code promo invalide ou expiré"));
        if (p.getMinSubtotal() != null && subtotal.compareTo(p.getMinSubtotal()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Ce code demande un minimum d'achat de " + p.getMinSubtotal() + " DH");
        }
        return p;
    }

    public BigDecimal discountFor(Promo p, BigDecimal subtotal) {
        BigDecimal d = p.getType() == PromoType.PERCENT
                ? subtotal.multiply(p.getAmount()).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP)
                : p.getAmount();
        return d.min(subtotal).setScale(2, RoundingMode.HALF_UP);
    }
}
