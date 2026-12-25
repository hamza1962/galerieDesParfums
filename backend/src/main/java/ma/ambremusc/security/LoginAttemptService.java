package ma.ambremusc.security;

import org.springframework.stereotype.Service;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Bloque une adresse IP 15 min après 5 échecs de connexion. */
@Service
public class LoginAttemptService {
    private static final int MAX = 5;
    private static final Duration LOCK = Duration.ofMinutes(15);
    private final Map<String, Attempts> byIp = new ConcurrentHashMap<>();

    private record Attempts(int count, Instant lockedUntil) {}

    public boolean isBlocked(String ip) {
        Attempts a = byIp.get(ip);
        return a != null && a.lockedUntil() != null && a.lockedUntil().isAfter(Instant.now());
    }

    public void failed(String ip) {
        byIp.compute(ip, (k, a) -> {
            int c = (a == null || (a.lockedUntil() != null && a.lockedUntil().isBefore(Instant.now()))) ? 1 : a.count() + 1;
            return new Attempts(c, c >= MAX ? Instant.now().plus(LOCK) : null);
        });
    }

    public void succeeded(String ip) { byIp.remove(ip); }
}
