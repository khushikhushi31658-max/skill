package com.landregistry.controller;

import com.landregistry.model.Plot;
import com.landregistry.service.PlotService;
import com.landregistry.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class PlotController implements HttpHandler {
    private final PlotService plotService = new PlotService();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        if (HttpUtil.handlePreflight(exchange)) return;
        if (HttpUtil.requireAuth(exchange) == null) return;

        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();

        try {
            if ("/api/plots".equals(path)) {
                if ("GET".equalsIgnoreCase(method)) {
                    HttpUtil.sendJson(exchange, 200, plotService.getAllPlots());
                    return;
                }
                if ("POST".equalsIgnoreCase(method)) {
                    Plot plot = HttpUtil.readJsonBody(exchange, Plot.class);
                    Plot created = plotService.createPlot(plot);
                    HttpUtil.sendJson(exchange, 201, created);
                    return;
                }
            }

            Integer id = HttpUtil.parsePathId(path, "/api/plots/");
            if (id != null) {
                if ("PUT".equalsIgnoreCase(method)) {
                    Plot plot = HttpUtil.readJsonBody(exchange, Plot.class);
                    Plot updated = plotService.updatePlot(id, plot);
                    HttpUtil.sendJson(exchange, 200, updated);
                    return;
                }
                if ("DELETE".equalsIgnoreCase(method)) {
                    plotService.deletePlot(id);
                    HttpUtil.sendJson(exchange, 200, Map.of("message", "Plot deleted.", "plotId", id));
                    return;
                }
            }

            HttpUtil.sendError(exchange, 404, "Plot endpoint not found.");
        } catch (IllegalArgumentException ex) {
            HttpUtil.sendError(exchange, 400, ex.getMessage());
        } catch (IllegalStateException ex) {
            HttpUtil.sendError(exchange, 409, ex.getMessage());
        } catch (SQLException ex) {
            HttpUtil.sendError(exchange, 500, "Database error: " + ex.getMessage());
        }
    }
}
