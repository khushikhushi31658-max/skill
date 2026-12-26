package com.landregistry.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Central JDBC connection factory.
 * Credentials are loaded from environment variables or db.properties,
 * never hardcoded in source code.
 */
public final class DatabaseConnection {
    private static final Properties PROPERTIES = new Properties();

    static {
        try (InputStream in = DatabaseConnection.class
                .getClassLoader()
                .getResourceAsStream("db.properties")) {
            if (in != null) {
                PROPERTIES.load(in);
            }
        } catch (IOException ex) {
            throw new ExceptionInInitializerError("Unable to read db.properties: " + ex.getMessage());
        }
    }

    private DatabaseConnection() {
    }

    public static Connection getConnection() throws SQLException {
        String url = getConfig("DB_URL", "db.url");
        String user = getConfig("DB_USER", "db.user");
        String password = getConfig("DB_PASSWORD", "db.password");

        if (url == null || url.isBlank() || user == null || user.isBlank() || password == null) {
            throw new SQLException(
                "Missing database configuration. Copy db.properties.example to db.properties or set DB_URL, DB_USER, and DB_PASSWORD."
            );
        }
        return DriverManager.getConnection(url, user, password);
    }

    public static int getServerPort() {
        String val = getConfig("SERVER_PORT", "server.port");
        if (val == null || val.isBlank()) {
            return 8080;
        }
        return Integer.parseInt(val.trim());
    }

    public static String getCorsOrigin() {
        String val = getConfig("CORS_ORIGIN", "cors.origin");
        return (val == null || val.isBlank()) ? "http://localhost:3000" : val.trim();
    }

    private static String getConfig(String envKey, String propKey) {
        String env = System.getenv(envKey);
        if (env != null && !env.isBlank()) {
            return env;
        }
        return PROPERTIES.getProperty(propKey);
    }
}
