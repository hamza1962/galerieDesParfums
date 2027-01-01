package ma.ambremusc.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import java.math.BigDecimal;

/** Règles de la boutique, modifiables dans application.yml. */
@ConfigurationProperties(prefix = "shop")
public record ShopProperties(
        String localCity,
        BigDecimal localDeliveryFee,
        BigDecimal otherDeliveryFee,
        BigDecimal freeSampleThreshold,
        String whatsappNumber,
        String deliveryDelay) {

    /** Les liens wa.me n'acceptent que des chiffres : on retire « + », espaces et tirets. */
    public ShopProperties {
        if (whatsappNumber != null) whatsappNumber = whatsappNumber.replaceAll("\\D", "");
    }
}
