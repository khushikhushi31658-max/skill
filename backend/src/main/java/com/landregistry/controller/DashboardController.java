package com.landregistry.controller;

import com.landregistry.dao.OwnerDAO;
import com.landregistry.dao.PlotDAO;
import com.landregistry.dao.TransferDAO;
import com.landregistry.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class DashboardController implements HttpHandler {
    private final OwnerDAO ownerDAO = new OwnerDAO();
    private final PlotDAO plotDAO = new PlotDAO();
    private final TransferDAO transferDAO = new TransferDAO();

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        if (HttpUtil.handlePreflight(exchange)) return;
        if (HttpUtil.requireAuth(exchange) == null) return;

        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            HttpUtil.sendError(exchange, 405, "Method not allowed.");
            return;
        }

        try {
            int totalPlots = plotDAO.countAll();
            int totalOwners = ownerDAO.countAll();
            int totalTransfers = transferDAO.countAll();
            int availablePlots = plotDAO.countByStatus("Active");

            HttpUtil.sendJson(exchange, 200, Map.of(
                "totalRegisteredPlots", totalPlots,
                "totalLandowners", totalOwners,
                "totalLandTransfers", totalTransfers,
                "totalAvailablePlots", availablePlots
            ));
        } catch (SQLException ex) {
            HttpUtil.sendError(exchange, 500, "Failed to load dashboard stats from MySQL: " + ex.getMessage());
        }
    }
}
