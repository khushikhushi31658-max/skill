package com.landregistry.controller;

import com.landregistry.service.AuthService;
import com.landregistry.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class AuthController implements HttpHandler {
    private final AuthService authService = new AuthService();

    private record LoginRequest(String username, String password) {
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        if (HttpUtil.handlePreflight(exchange)) return;

        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();

        try {
            if ("/api/auth/login".equals(path) && "POST".equalsIgnoreCase(method)) {
                LoginRequest req = HttpUtil.readJsonBody(exchange, LoginRequest.class);
                if (req == null) {
                    HttpUtil.sendError(exchange, 400, "Invalid login payload.");
                    return;
                }
                Map<String, Object> result = authService.login(req.username(), req.password());
                HttpUtil.sendJson(exchange, 200, result);
                return;
            }

            if ("/api/auth/logout".equals(path) && "POST".equalsIgnoreCase(method)) {
                String authHeader = exchange.getRequestHeaders().getFirst("Authorization");
                if (authHeader != null && authHeader.startsWith("Bearer ")) {
                    authService.logout(authHeader.substring(7).trim());
                }
                HttpUtil.sendJson(exchange, 200, Map.of("message", "Logged out successfully."));
                return;
            }

            HttpUtil.sendError(exchange, 404, "Auth endpoint not found.");
        } catch (IllegalArgumentException ex) {
            HttpUtil.sendError(exchange, 400, ex.getMessage());
        } catch (SecurityException ex) {
            HttpUtil.sendError(exchange, 401, ex.getMessage());
        } catch (SQLException ex) {
            HttpUtil.sendError(exchange, 500, "Database error during authentication: " + ex.getMessage());
        }
    }
}
