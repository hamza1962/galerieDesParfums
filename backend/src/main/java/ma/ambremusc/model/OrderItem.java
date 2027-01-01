package ma.ambremusc.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
public class OrderItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @JsonIgnore @ManyToOne(optional = false) private CustomerOrder order;
    private Long productId;
    private String productName;
    private BigDecimal unitPrice;
    private int quantity;
    /** Capacité de la décante commandée, ou null pour un flacon entier. */
    private Integer decantMl;
    /** Pack Generic commandé, ou null pour un produit du catalogue (productId est alors rempli). */
    private Long packId;
    private Integer packVolumeMl;
    /** Parfums choisis pour ce pack, tels qu'ils étaient à la commande. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "order_item_perfume", joinColumns = @JoinColumn(name = "order_item_id"))
    @OrderColumn(name = "position")
    @org.hibernate.annotations.Fetch(org.hibernate.annotations.FetchMode.SUBSELECT)
    private List<PackPerfume> packPerfumes = new ArrayList<>();

    public Long getId() { return id; }
    public CustomerOrder getOrder() { return order; }
    public void setOrder(CustomerOrder order) { this.order = order; }
    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }
    public Integer getDecantMl() { return decantMl; }
    public void setDecantMl(Integer decantMl) { this.decantMl = decantMl; }
    public Long getPackId() { return packId; }
    public void setPackId(Long packId) { this.packId = packId; }
    public Integer getPackVolumeMl() { return packVolumeMl; }
    public void setPackVolumeMl(Integer packVolumeMl) { this.packVolumeMl = packVolumeMl; }
    public List<PackPerfume> getPackPerfumes() { return packPerfumes; }
    public void setPackPerfumes(List<PackPerfume> packPerfumes) { this.packPerfumes = packPerfumes; }
}
