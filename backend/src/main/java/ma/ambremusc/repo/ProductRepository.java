package ma.ambremusc.repo;

import ma.ambremusc.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findBySlugAndActiveTrue(String slug);
    boolean existsBySlug(String slug);
    List<Product> findByLabelsId(Long labelId);
    /** Parfums proposés dans les packs Generic, même s'ils sont masqués dans la boutique. */
    List<Product> findByGenericTrueOrderByNameFrAsc();
    /** Produits du catalogue, sans les parfums créés seulement pour les packs Generic. */
    List<Product> findByGenericOnlyFalse();
    List<Product> findByNameFrIgnoreCaseAndMaisonNameIgnoreCase(String nameFr, String maison);
    long countByMaisonId(Long maisonId);
    List<Product> findByMaisonIsNullAndLegacyBrandIsNotNull();

    /** Produits visibles portant tous les labels demandés (labelCount = 0 : pas de filtre). */
    @Query("""
        select p from Product p left join p.maison m where p.active = true
          and (:labelCount = 0 or (select count(l) from Product p2 join p2.labels l
                                where p2.id = p.id and l.slug in :labels) = :labelCount)
          and (:maison is null or m.slug = :maison)
          and (:q is null or lower(p.nameFr) like lower(concat('%', :q, '%'))
               or p.nameAr like concat('%', :q, '%')
               or lower(m.name) like lower(concat('%', :q, '%')))
        order by p.featured desc, p.id desc
        """)
    List<Product> search(@Param("labels") Collection<String> labels, @Param("labelCount") long labelCount,
                         @Param("maison") String maison, @Param("q") String q);
}
