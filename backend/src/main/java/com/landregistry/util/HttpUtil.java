package com.landregistry.util;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.landregistry.config.DatabaseConnection;
import com.landregistry.model.AdminUser;
import com.sun.net.httpserver.HttpExchange;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Shared HTTP utilities for CORS headers, JSON reading/writing,
 * query parsing, and Bearer session authentication.
 */
public final class HttpUtil {
    public static final Gson GSON = new GsonBuilder().serializeNulls().create();

    private HttpUtil() {
    }

    public static void addCorsHeaders(HttpExchange exchange) {
        String origin = exchange.getRequestHeaders().getFirst("Origin");
        String allowed = DatabaseConnection.getCorsOrigin();
        if (origin != null && (origin.equals(allowed) || origin.startsWith("http://localhost:"))) {
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", origin);
        } else {
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", allowed);
        }
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization");
        exchange.getResponseHeaders().set("Access-Control-Allow-Credentials", "true");
    }

    public static boolean handlePreflight(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            exchange.close();
            return true;
        }
        return false;
    }

    public static void sendJson(HttpExchange exchange, int statusCode, Object body) throws IOException {
        addCorsHeaders(exchange);
        byte[] bytes = GSON.toJson(body).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    public static void sendError(HttpExchange exchange, int statusCode, String message) throws IOException {
        sendJson(exchange, statusCode, Map.of("error", message));
    }

    public static <T> T readJsonBody(HttpExchange exchange, Class<T> clazz) throws IOException {
        try (InputStream is = exchange.getRequestBody()) {
            String raw = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            return GSON.fromJson(raw, clazz);
        }
    }

    public static AdminUser requireAuth(HttpExchange exchange) throws IOException {
        String authHeader = exchange.getRequestHeaders().getFirst("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            AdminUser user = SessionManager.validateToken(token);
            if (user != null) {
                return user;
            }
        }
        sendError(exchange, 401, "Authentication required. Please log in.");
        return null;
    }

    public static Integer parsePathId(String path, String prefix) {
        if (!path.startsWith(prefix)) {
            return null;
        }
        String remainder = path.substring(prefix.length()).trim();
        if (remainder.isEmpty() || remainder.contains("/")) {
            return null;
        }
        try {
            return Integer.parseInt(remainder);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    public static Map<String, String> parseQueryParams(String query) {
        Map<String, String> params = new HashMap<>();
        if (query == null || query.isBlank()) {
            return params;
        }
        for (String pair : query.split("&")) {
            String[] parts = pair.split("=", 2);
            if (parts.length == 2) {
                String key = URLDecoder.decode(parts[0], StandardCharsets.UTF_8);
                String val = URLDecoder.decode(parts[1], StandardCharsets.UTF_8);
                params.put(key, val);
            }
        }
        return params;
    }
}
