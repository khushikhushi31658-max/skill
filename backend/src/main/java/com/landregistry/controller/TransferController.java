package com.landregistry.controller;

import com.landregistry.model.Transfer;
import com.landregistry.service.TransferService;
import com.landregistry.util.HttpUtil;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;

import java.io.IOException;
import java.sql.SQLException;

public class TransferController implements HttpHandler {
    private final TransferService transferService = new TransferService();

    private record TransferRequest(int plotId, int newOwnerId, String transferDate, String transferReason) {
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
        if (HttpUtil.handlePreflight(exchange)) return;
        if (HttpUtil.requireAuth(exchange) == null) return;

        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();

        try {
            if ("/api/transfers".equals(path)) {
                if ("GET".equalsIgnoreCase(method)) {
                    HttpUtil.sendJson(exchange, 200, transferService.getAllTransfers());
                    return;
                }
                if ("POST".equalsIgnoreCase(method)) {
                    TransferRequest req = HttpUtil.readJsonBody(exchange, TransferRequest.class);
                    if (req == null) {
                        HttpUtil.sendError(exchange, 400, "Invalid transfer request.");
                        return;
                    }
                    Transfer created = transferService.executeTransfer(
                        req.plotId(),
                        req.newOwnerId(),
                        req.transferDate(),
                        req.transferReason()
                    );
                    HttpUtil.sendJson(exchange, 201, created);
                    return;
                }
            }

            HttpUtil.sendError(exchange, 404, "Transfer endpoint not found.");
        } catch (IllegalArgumentException ex) {
            HttpUtil.sendError(exchange, 400, ex.getMessage());
        } catch (IllegalStateException ex) {
            HttpUtil.sendError(exchange, 409, ex.getMessage());
        } catch (SQLException ex) {
            HttpUtil.sendError(exchange, 500, "Transaction failed and rolled back: " + ex.getMessage());
        }
    }
}
