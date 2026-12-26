export interface JavaProjectFile {
  path: string;
  title: string;
  category: 'Database SQL' | 'Maven & Config' | 'REST Controllers' | 'Service & DAO' | 'API Client';
  description: string;
  content: string;
}

export const JAVA_PROJECT_FILES: JavaProjectFile[] = [
  {
    path: 'database/land_records_db.sql',
    title: 'MySQL 8 Database Schema & Seed Data',
    category: 'Database SQL',
    description: 'Creates land_records_db with admins, owners, plots, and transfers tables, foreign keys, unique constraints, CHECK constraints, indexes, and sample data.',
    content: `CREATE DATABASE IF NOT EXISTS land_records_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE land_records_db;

CREATE TABLE IF NOT EXISTS admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash CHAR(64) NOT NULL,
    salt VARCHAR(32) NOT NULL DEFAULT '',
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(60) NOT NULL DEFAULT 'Administrator'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS owners (
    owner_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    mobile_number VARCHAR(15) NOT NULL UNIQUE,
    email VARCHAR(150) NULL,
    address TEXT NOT NULL,
    registration_date DATE NOT NULL,
    INDEX idx_owners_full_name (full_name),
    INDEX idx_owners_mobile (mobile_number)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS plots (
    plot_id INT AUTO_INCREMENT PRIMARY KEY,
    survey_number VARCHAR(60) NOT NULL UNIQUE,
    owner_id INT NOT NULL,
    land_area DECIMAL(12, 2) NOT NULL CHECK (land_area > 0),
    area_unit ENUM('Sq. Ft.', 'Sq. Meters', 'Acres', 'Hectares', 'Guntas') NOT NULL,
    land_type ENUM('Agricultural', 'Residential', 'Commercial', 'Industrial', 'Institutional') NOT NULL,
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    registration_date DATE NOT NULL,
    land_description TEXT NULL,
    status ENUM('Active', 'Under Dispute', 'Restricted', 'Archived') NOT NULL DEFAULT 'Active',
    CONSTRAINT fk_plots_owner FOREIGN KEY (owner_id) REFERENCES owners(owner_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transfers (
    transfer_id INT AUTO_INCREMENT PRIMARY KEY,
    plot_id INT NOT NULL,
    previous_owner_id INT NOT NULL,
    new_owner_id INT NOT NULL,
    transfer_date DATE NOT NULL,
    transfer_reason VARCHAR(255) NOT NULL,
    transfer_status ENUM('Completed', 'Verified', 'Rolled Back') NOT NULL DEFAULT 'Completed',
    CONSTRAINT chk_transfer_distinct_owners CHECK (previous_owner_id <> new_owner_id),
    CONSTRAINT fk_transfers_plot FOREIGN KEY (plot_id) REFERENCES plots(plot_id) ON DELETE RESTRICT,
    CONSTRAINT fk_transfers_prev_owner FOREIGN KEY (previous_owner_id) REFERENCES owners(owner_id) ON DELETE RESTRICT,
    CONSTRAINT fk_transfers_new_owner FOREIGN KEY (new_owner_id) REFERENCES owners(owner_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Full seed data file is located at /database/land_records_db.sql in this workspace.`,
  },
  {
    path: 'backend/pom.xml',
    title: 'Java 21 Maven Configuration',
    category: 'Maven & Config',
    description: 'Uses Java 21, mysql-connector-j 8.4.0, Gson 2.11.0, and exec-maven-plugin to launch com.landregistry.Main.',
    content: `<project xmlns="http://maven.apache.org/POM/4.0.0">
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.landregistry</groupId>
    <artifactId>land-registry-backend</artifactId>
    <version>1.0.0</version>
    <properties>
        <maven.compiler.release>21</maven.compiler.release>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    </properties>
    <dependencies>
        <dependency>
            <groupId>com.mysql</groupId>
            <artifactId>mysql-connector-j</artifactId>
            <version>8.4.0</version>
        </dependency>
        <dependency>
            <groupId>com.google.code.gson</groupId>
            <artifactId>gson</artifactId>
            <version>2.11.0</version>
        </dependency>
    </dependencies>
</project>`,
  },
  {
    path: 'backend/src/main/java/com/landregistry/Main.java',
    title: 'REST Server Entry Point',
    category: 'REST Controllers',
    description: 'Starts Java 21 HttpServer on port 8080 mounting auth, owners, plots, transfers, search, and dashboard routes.',
    content: `package com.landregistry;

import com.landregistry.config.DatabaseConnection;
import com.landregistry.controller.*;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;

public class Main {
    public static void main(String[] args) throws Exception {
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
}`,
  },
  {
    path: 'backend/src/main/java/com/landregistry/service/TransferService.java',
    title: 'Atomic Ownership Transfer Transaction',
    category: 'Service & DAO',
    description: 'Locks the plot row, validates both owners, inserts permanent transfer history, updates plot owner, and commits or rolls back atomically.',
    content: `// Full source file located at /backend/src/main/java/com/landregistry/service/TransferService.java
conn.setAutoCommit(false);
// 1. SELECT owner_id, status FROM plots WHERE plot_id = ? FOR UPDATE
// 2. Verify plot status == 'Active'
// 3. SELECT owner_id FROM owners WHERE owner_id = ?
// 4. Verify currentOwnerId != newOwnerId
// 5. INSERT INTO transfers (...) VALUES (?, ?, ?, ?, ?, 'Completed')
// 6. UPDATE plots SET owner_id = ? WHERE plot_id = ?
conn.commit();
// On any exception -> conn.rollback();`,
  },
  {
    path: 'REST API Endpoints Summary',
    title: 'Complete REST API Contract',
    category: 'API Client',
    description: 'All endpoints wired in /src/services/api.ts and served by the Java 21 backend on http://localhost:8080/api.',
    content: `Authentication
  POST   /api/auth/login       Authenticate admin, returns Bearer token + user
  POST   /api/auth/logout      Invalidate active session token

Dashboard
  GET    /api/dashboard/stats  Returns totalRegisteredPlots, totalLandowners,
                               totalLandTransfers, totalAvailablePlots

Owners
  GET    /api/owners           List all landowners
  POST   /api/owners           Create new landowner (validates mobile & duplicates)
  PUT    /api/owners/{id}      Update landowner details
  DELETE /api/owners/{id}      Delete eligible landowner (blocks if owns plots/history)

Plots
  GET    /api/plots            List all registered plots
  POST   /api/plots            Register new plot (unique survey number enforced)
  PUT    /api/plots/{id}       Update plot details (owner changed only via Transfer)
  DELETE /api/plots/{id}       Delete eligible plot (blocks if transfer history exists)

Transfers
  GET    /api/transfers        List permanent ownership transfer history
  POST   /api/transfers        Execute atomic JDBC ownership transfer transaction

Search
  GET    /api/search           Query params: plotId, surveyNumber, ownerName,
                               village, taluk, district`,
  },
];
