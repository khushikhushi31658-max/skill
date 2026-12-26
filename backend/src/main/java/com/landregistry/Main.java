package com.landregistry;

import com.landregistry.config.DatabaseConnection;
import com.landregistry.controller.*;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;

/**
 * Lightweight Java 21 REST API server for the Land Registry system.
 * Uses pure JDBC + MySQL Connector/J with zero heavy frameworks.
 */
public class Main {
    public static void main(String[] args) throws IOException {
        int port = DatabaseConnection.getServerPort();
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        server.createContext("/api/auth/", new AuthController());
        server.createContext("/api/owners", new OwnerController());
        server.createContext("/api/plots", new PlotController());
        server.createContext("/api/transfers", new TransferController());
        server.createContext("/api/search", new SearchController());
        server.createContext("/api/dashboard/stats", new DashboardController());

        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.start();

        System.out.println("Land Registry Java 21 JDBC API running at http://localhost:" + port + "/api");
    }
}
