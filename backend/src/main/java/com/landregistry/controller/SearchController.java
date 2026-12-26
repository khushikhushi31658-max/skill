package com.landregistry.controller;

import com.landregistry.service.PlotService;
import com.landregistry.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class SearchController implements HttpHandler {
    private final PlotService plotService = new PlotService();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        if (HttpUtil.handlePreflight(exchange)) return;
        if (HttpUtil.requireAuth(exchange) == null) return;

        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            HttpUtil.sendError(exchange, 405, "Method not allowed.");
            return;
        }

        Map<String, String> params = HttpUtil.parseQueryParams(exchange.getRequestURI().getRawQuery());
        try {
            var results = plotService.searchPlots(
                params.get("plotId"),
                params.get("surveyNumber"),
                params.get("ownerName"),
                params.get("village"),
                params.get("taluk"),
                params.get("district")
            );
            HttpUtil.sendJson(exchange, 200, results);
        } catch (SQLException ex) {
            HttpUtil.sendError(exchange, 500, "Search query failed: " + ex.getMessage());
        }
    }
}
