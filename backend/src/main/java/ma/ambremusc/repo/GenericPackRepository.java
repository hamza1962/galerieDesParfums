package ma.ambremusc.repo;

import ma.ambremusc.model.GenericPack;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface GenericPackRepository extends JpaRepository<GenericPack, Long> {
    List<GenericPack> findAllByOrderByPerfumeCountAscVolumeMlAsc();
    List<GenericPack> findByActiveTrueOrderByPerfumeCountAscVolumeMlAsc();
    Optional<GenericPack> findFirstByPerfumeCountAndVolumeMl(int perfumeCount, int volumeMl);
}
