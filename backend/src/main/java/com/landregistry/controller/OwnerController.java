package com.landregistry.controller;

import com.landregistry.model.Owner;
import com.landregistry.service.OwnerService;
import com.landregistry.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class OwnerController implements HttpHandler {
    private final OwnerService ownerService = new OwnerService();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        if (HttpUtil.handlePreflight(exchange)) return;
        if (HttpUtil.requireAuth(exchange) == null) return;

        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();

        try {
            if ("/api/owners".equals(path)) {
                if ("GET".equalsIgnoreCase(method)) {
                    HttpUtil.sendJson(exchange, 200, ownerService.getAllOwners());
                    return;
                }
                if ("POST".equalsIgnoreCase(method)) {
                    Owner owner = HttpUtil.readJsonBody(exchange, Owner.class);
                    Owner created = ownerService.createOwner(owner);
                    HttpUtil.sendJson(exchange, 201, created);
                    return;
                }
            }

            Integer id = HttpUtil.parsePathId(path, "/api/owners/");
            if (id != null) {
                if ("PUT".equalsIgnoreCase(method)) {
                    Owner owner = HttpUtil.readJsonBody(exchange, Owner.class);
                    Owner updated = ownerService.updateOwner(id, owner);
                    HttpUtil.sendJson(exchange, 200, updated);
                    return;
                }
                if ("DELETE".equalsIgnoreCase(method)) {
                    ownerService.deleteOwner(id);
                    HttpUtil.sendJson(exchange, 200, Map.of("message", "Owner deleted.", "ownerId", id));
                    return;
                }
            }

            HttpUtil.sendError(exchange, 404, "Owner endpoint not found.");
        } catch (IllegalArgumentException ex) {
            HttpUtil.sendError(exchange, 400, ex.getMessage());
        } catch (IllegalStateException ex) {
            HttpUtil.sendError(exchange, 409, ex.getMessage());
        } catch (SQLException ex) {
            HttpUtil.sendError(exchange, 500, "Database error: " + ex.getMessage());
        }
    }
}
