package ma.ambremusc.web;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.util.Map;
import java.util.UUID;

/** Envoi des photos produits (admin). Les fichiers sont servis sous /uploads/. */
@RestController
@RequestMapping("/api/admin/uploads")
public class UploadController {
    private static final Map<String, String> TYPES = Map.of("image/jpeg", ".jpg", "image/png", ".png", "image/webp", ".webp");
    private final Path dir;

    public UploadController(@Value("${app.upload-dir}") String dir) throws IOException {
        this.dir = Paths.get(dir).toAbsolutePath().normalize();
        Files.createDirectories(this.dir);
    }

    @PostMapping
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) throws IOException {
        String ext = TYPES.get(file.getContentType());
        if (ext == null || !looksLikeImage(file)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formats acceptés : JPG, PNG, WEBP");
        }
        // Nom de fichier généré : on n'utilise jamais le nom envoyé par le navigateur.
        String name = UUID.randomUUID() + ext;
        file.transferTo(dir.resolve(name));
        return Map.of("url", "/uploads/" + name);
    }

    /** Vérifie la signature binaire, pas seulement le type déclaré. */
    private static boolean looksLikeImage(MultipartFile f) throws IOException {
        byte[] h = new byte[12];
        try (InputStream in = f.getInputStream()) {
            if (in.read(h) < 12) return false;
        }
        boolean jpg = (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8;
        boolean png = (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G';
        boolean webp = h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F' && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P';
        return jpg || png || webp;
    }
}
