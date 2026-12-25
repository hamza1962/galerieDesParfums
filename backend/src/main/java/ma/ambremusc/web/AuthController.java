package ma.ambremusc.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import ma.ambremusc.config.AdminProperties;
import ma.ambremusc.security.LoginAttemptService;
import ma.ambremusc.security.TokenService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AdminProperties admin;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final LoginAttemptService attempts;
    private final String passwordHash;

    public AuthController(AdminProperties admin, PasswordEncoder encoder, TokenService tokens, LoginAttemptService attempts) {
        this.admin = admin; this.encoder = encoder; this.tokens = tokens; this.attempts = attempts;
        if (admin.passwordHash() != null && !admin.passwordHash().isBlank()) {
            this.passwordHash = admin.passwordHash();
        } else if (admin.password() != null && !admin.password().isBlank()) {
            this.passwordHash = encoder.encode(admin.password());
        } else {
            throw new IllegalStateException("Définir ADMIN_PASSWORD_HASH (ou ADMIN_PASSWORD en local)");
        }
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    @PostMapping("/login")
    public Map<String, String> login(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        String ip = http.getRemoteAddr();
        if (attempts.isBlocked(ip)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Trop de tentatives, réessayez dans 15 minutes");
        }
        boolean userOk = MessageDigest.isEqual(req.username().getBytes(StandardCharsets.UTF_8),
                admin.username().getBytes(StandardCharsets.UTF_8));
        boolean passOk = encoder.matches(req.password(), passwordHash);
        if (!(userOk && passOk)) {
            attempts.failed(ip);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants incorrects");
        }
        attempts.succeeded(ip);
        return Map.of("token", tokens.issue(req.username()));
    }

    @PostMapping("/logout")
    public void logout(@RequestHeader(value = "Authorization", required = false) String h) {
        if (h != null && h.startsWith("Bearer ")) tokens.revoke(h.substring(7));
    }
}
