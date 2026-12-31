package com.gamage.sms.security;

import com.gamage.sms.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    private final SecretKey signingKey;
    private final JwtParser jwtParser;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs
    ) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT secret (app.jwt.secret / JWT_SECRET) must not be blank");
        }
        if (expirationMs <= 0) {
            throw new IllegalStateException("JWT expiration (app.jwt.expiration-ms) must be positive");
        }
        this.signingKey = buildSigningKey(secret.trim());
        this.jwtParser = Jwts.parser().verifyWith(this.signingKey).build();
        this.expirationMs = expirationMs;
    }

    public String generateToken(User user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("uid", user.getId())
                .claim("role", user.getRole().name())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    public String extractValidUsername(String token) {
        Claims claims = parseClaims(token);
        String subject = claims.getSubject();
        Date expiration = claims.getExpiration();
        if (subject == null || expiration == null || !expiration.after(new Date())) {
            return null;
        }
        return subject;
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        try {
            String subject = extractValidUsername(token);
            return subject != null
                    && subject.equalsIgnoreCase(userDetails.getUsername())
                    && userDetails.isEnabled();
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    private Claims parseClaims(String token) {
        return jwtParser.parseSignedClaims(token).getPayload();
    }

    private SecretKey buildSigningKey(String secret) {
        byte[] keyBytes;
        try {
            byte[] decoded = Decoders.BASE64.decode(secret);
            if (decoded.length >= 32) {
                keyBytes = decoded;
            } else {
                keyBytes = ensureMinimumKeyLength(secret.getBytes(StandardCharsets.UTF_8));
            }
        } catch (RuntimeException ex) {
            keyBytes = ensureMinimumKeyLength(secret.getBytes(StandardCharsets.UTF_8));
        }
        return Keys.hmacShaKeyFor(keyBytes);
    }

    private byte[] ensureMinimumKeyLength(byte[] raw) {
        if (raw.length >= 32) {
            return raw;
        }
        log.warn("JWT secret is shorter than 32 bytes (256 bits); deriving a 256-bit key via SHA-256. Configure a >=32-character JWT_SECRET in production.");
        try {
            return MessageDigest.getInstance("SHA-256").digest(raw);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }
}
