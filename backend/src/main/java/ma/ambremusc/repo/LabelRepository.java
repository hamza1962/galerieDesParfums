package ma.ambremusc.repo;

import ma.ambremusc.model.Label;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LabelRepository extends JpaRepository<Label, Long> {
    List<Label> findAllByOrderBySortOrderAscIdAsc();
    Optional<Label> findBySlug(String slug);
    Optional<Label> findFirstByNameFrIgnoreCase(String nameFr);
    Optional<Label> findFirstByDecanteTrue();
    boolean existsBySlug(String slug);
}
