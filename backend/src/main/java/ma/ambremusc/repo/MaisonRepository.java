package ma.ambremusc.repo;

import ma.ambremusc.model.Maison;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface MaisonRepository extends JpaRepository<Maison, Long> {
    Optional<Maison> findByNameIgnoreCase(String name);
    boolean existsBySlug(String slug);

    /** Une maison avec son nombre de produits. */
    record Usage(Long id, String slug, String name, String country, long productCount) {}

    /** Toutes les maisons, la plus utilisée d'abord (nombre de produits, hors parfums Generic seulement), puis par ordre alphabétique. */
    @Query("""
        select new ma.ambremusc.repo.MaisonRepository$Usage(m.id, m.slug, m.name, m.country, count(p))
        from Maison m left join Product p on p.maison = m and p.genericOnly = false
        group by m.id, m.slug, m.name, m.country
        order by count(p) desc, lower(m.name) asc
        """)
    List<Usage> findAllByUsage();

    /** Maisons ayant au moins un produit visible, la plus utilisée d'abord (pour la boutique). */
    @Query("""
        select new ma.ambremusc.repo.MaisonRepository$Usage(m.id, m.slug, m.name, m.country, count(p))
        from Maison m join Product p on p.maison = m
        where p.active = true
        group by m.id, m.slug, m.name, m.country
        order by count(p) desc, lower(m.name) asc
        """)
    List<Usage> findPublicByUsage();
}
