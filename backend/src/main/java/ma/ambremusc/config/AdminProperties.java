package ma.ambremusc.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Compte admin. En production, définir ADMIN_USERNAME et ADMIN_PASSWORD_HASH (hash BCrypt).
 * ADMIN_PASSWORD (mot de passe en clair) n'est accepté que pour le développement local.
 */
@ConfigurationProperties(prefix = "admin")
public record AdminProperties(String username, String passwordHash, String password) {}
