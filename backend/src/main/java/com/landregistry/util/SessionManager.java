package com.landregistry.util;

import com.landregistry.model.AdminUser;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory Bearer session store for administrator REST requests.
 */
public final class SessionManager {
    private static final long SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Map<String, SessionEntry> SESSIONS = new ConcurrentHashMap<>();

    private record SessionEntry(AdminUser user, Instant expiresAt) {
    }

    private SessionManager() {
    }

    public static String createSession(AdminUser user) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        SESSIONS.put(token, new SessionEntry(user, Instant.now().plusSeconds(SESSION_TTL_SECONDS)));
        return token;
    }

    public static AdminUser validateToken(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        SessionEntry entry = SESSIONS.get(token);
        if (entry == null) {
            return null;
        }
        if (Instant.now().isAfter(entry.expiresAt())) {
            SESSIONS.remove(token);
            return null;
        }
        return entry.user();
    }

    public static void invalidate(String token) {
        if (token != null) {
            SESSIONS.remove(token);
        }
    }
}
