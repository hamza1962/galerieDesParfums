package ma.ambremusc.repo;

import ma.ambremusc.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findBySlugAndActiveTrue(String slug);
    boolean existsBySlug(String slug);
    long countByCategoryId(Long categoryId);
    long countByMaisonId(Long maisonId);
    List<Product> findByMaisonIsNullAndLegacyBrandIsNotNull();

    @Query("""
        select p from Product p left join p.maison m where p.active = true
          and (:category is null or p.category.slug = :category)
          and (:maison is null or m.slug = :maison)
          and (:q is null or lower(p.nameFr) like lower(concat('%', :q, '%'))
               or p.nameAr like concat('%', :q, '%')
               or lower(m.name) like lower(concat('%', :q, '%')))
        order by p.featured desc, p.id desc
        """)
    List<Product> search(@Param("category") String category, @Param("maison") String maison, @Param("q") String q);
}
