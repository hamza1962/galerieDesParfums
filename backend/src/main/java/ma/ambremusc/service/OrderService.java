package ma.ambremusc.service;

import ma.ambremusc.config.ShopProperties;
import ma.ambremusc.model.CustomerOrder;
import ma.ambremusc.model.Decant;
import ma.ambremusc.model.OrderItem;
import ma.ambremusc.model.OrderStatus;
import ma.ambremusc.model.Product;
import ma.ambremusc.model.Promo;
import ma.ambremusc.repo.OrderRepository;
import ma.ambremusc.repo.ProductRepository;
import ma.ambremusc.web.dto.OrderRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
public class OrderService {
    private final ProductRepository products;
    private final OrderRepository orders;
    private final PromoService promoService;
    private final ShopProperties shop;
    private final SecureRandom random = new SecureRandom();

    public OrderService(ProductRepository products, OrderRepository orders, PromoService promoService, ShopProperties shop) {
        this.products = products;
        this.orders = orders;
        this.promoService = promoService;
        this.shop = shop;
    }

    public BigDecimal deliveryFeeFor(String city) {
        return normalize(city).equals(normalize(shop.localCity()))
                ? shop.localDeliveryFee() : shop.otherDeliveryFee();
    }

    /** Les prix sont toujours recalculés côté serveur : on ne fait pas confiance au panier du navigateur. */
    @Transactional
    public CustomerOrder place(OrderRequest req) {
        CustomerOrder order = new CustomerOrder();
        order.setFullName(req.fullName().trim());
        order.setPhone(req.phone().replaceAll("\\s", ""));
        order.setCity(req.city().trim());
        order.setAddress(req.address().trim());
        order.setNote(req.note());

        BigDecimal subtotal = BigDecimal.ZERO;
        for (OrderRequest.Line line : req.items()) {
            Product p = products.findById(line.productId())
                    .filter(Product::isActive)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Produit introuvable : " + line.productId()));
            BigDecimal unitPrice;
            if (line.decantMl() != null) {
                // Les décantes ne touchent pas au stock, qui compte les flacons entiers.
                unitPrice = p.getDecants().stream().filter(d -> line.decantMl().equals(d.volumeMl())).findFirst()
                        .map(Decant::price)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                                p.getNameFr() + " n'est plus disponible en décante de " + line.decantMl() + " ml"));
            } else {
                if (p.getStock() < line.quantity()) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock insuffisant pour " + p.getNameFr());
                }
                p.setStock(p.getStock() - line.quantity());
                unitPrice = p.getPrice();
            }
            OrderItem item = new OrderItem();
            item.setProductId(p.getId());
            item.setProductName(p.getNameFr());
            item.setUnitPrice(unitPrice);
            item.setDecantMl(line.decantMl());
            item.setQuantity(line.quantity());
            order.addItem(item);
            subtotal = subtotal.add(unitPrice.multiply(BigDecimal.valueOf(line.quantity())));
        }

        BigDecimal discount = BigDecimal.ZERO;
        if (req.promoCode() != null && !req.promoCode().isBlank()) {
            Promo promo = promoService.validate(req.promoCode(), subtotal);
            discount = promoService.discountFor(promo, subtotal);
            promo.setUsedCount(promo.getUsedCount() + 1);
            order.setPromoCode(promo.getCode());
        }

        BigDecimal fee = deliveryFeeFor(req.city());
        order.setSubtotal(subtotal);
        order.setDiscount(discount);
        order.setDeliveryFee(fee);
        order.setTotal(subtotal.subtract(discount).add(fee));
        order.setFreeSample(subtotal.subtract(discount).compareTo(shop.freeSampleThreshold()) >= 0);
        order.setReference("GP-" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + "-"
                + (100000 + random.nextInt(900000)));
        return orders.save(order);
    }

    /**
     * Change le statut et garde le stock juste : annuler remet les articles en stock,
     * rétablir une commande annulée les reprend (erreur 409 si le stock ne suffit plus).
     */
    @Transactional
    public CustomerOrder changeStatus(Long id, OrderStatus status) {
        CustomerOrder order = orders.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        boolean wasCancelled = order.getStatus() == OrderStatus.ANNULEE;
        boolean cancelled = status == OrderStatus.ANNULEE;
        if (wasCancelled != cancelled) {
            for (OrderItem item : order.getItems()) {
                if (item.getDecantMl() != null) continue; // décante : pas de stock à suivre
                // Produit supprimé depuis la commande : plus de stock à suivre.
                Product p = products.findById(item.getProductId()).orElse(null);
                if (p == null) continue;
                int stock = p.getStock() + (cancelled ? item.getQuantity() : -item.getQuantity());
                if (stock < 0) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Stock insuffisant pour " + p.getNameFr());
                }
                p.setStock(stock);
            }
        }
        order.setStatus(status);
        return order;
    }

    static String normalize(String s) {
        if (s == null) return "";
        String n = Normalizer.normalize(s.trim().toLowerCase(), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.equals("فاس") ? "fes" : n.replace("fez", "fes");
    }
}
