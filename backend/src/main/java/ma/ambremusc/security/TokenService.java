package ma.ambremusc.security;

import org.springframework.stereotype.Service;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/** Jetons de session admin opaques, aléatoires, valables 8 h. */
@Service
public class TokenService {
    private static final Duration TTL = Duration.ofHours(8);
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    record Session(String username, Instant expiresAt) {}

    public String issue(String username) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.put(token, new Session(username, Instant.now().plus(TTL)));
        return token;
    }

    public Optional<String> validate(String token) {
        Session s = sessions.get(token);
        if (s == null) return Optional.empty();
        if (s.expiresAt().isBefore(Instant.now())) { sessions.remove(token); return Optional.empty(); }
        return Optional.of(s.username());
    }

    public void revoke(String token) { sessions.remove(token); }
}
