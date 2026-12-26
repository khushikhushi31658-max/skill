package com.landregistry.service;

import com.landregistry.config.DatabaseConnection;
import com.landregistry.dao.TransferDAO;
import com.landregistry.model.Transfer;

import java.sql.*;
import java.util.List;

/**
 * Core transaction service executing land ownership transfers inside
 * a single atomic JDBC database transaction with automatic rollback on failure.
 */
public class TransferService {
    private final TransferDAO transferDAO = new TransferDAO();

    public List<Transfer> getAllTransfers() throws SQLException {
        return transferDAO.findAll();
    }

    public Transfer executeTransfer(int plotId, int newOwnerId, String transferDate, String transferReason)
            throws SQLException {
        if (transferDate == null || transferDate.isBlank()) {
            throw new IllegalArgumentException("Transfer date is required.");
        }
        if (transferReason == null || transferReason.trim().length() < 4) {
            throw new IllegalArgumentException("Transfer reason must be at least 4 characters.");
        }

        String lockPlotSql = "SELECT owner_id, status FROM plots WHERE plot_id = ? FOR UPDATE";
        String checkOwnerSql = "SELECT owner_id FROM owners WHERE owner_id = ?";
        String insertHistorySql =
            "INSERT INTO transfers (plot_id, previous_owner_id, new_owner_id, transfer_date, transfer_reason, transfer_status) " +
            "VALUES (?, ?, ?, ?, ?, 'Completed')";
        String updatePlotOwnerSql = "UPDATE plots SET owner_id = ? WHERE plot_id = ?";

        Connection conn = null;
        try {
            conn = DatabaseConnection.getConnection();
            conn.setAutoCommit(false); // Start atomic JDBC transaction

            // 1. Verify plot exists and lock row
            int currentOwnerId;
            String plotStatus;
            try (PreparedStatement ps = conn.prepareStatement(lockPlotSql)) {
                ps.setInt(1, plotId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new IllegalArgumentException("Plot ID " + plotId + " does not exist.");
                    }
                    currentOwnerId = rs.getInt("owner_id");
                    plotStatus = rs.getString("status");
                }
            }

            if (!"Active".equalsIgnoreCase(plotStatus)) {
                throw new IllegalStateException("Only Active plots may be transferred. Current status: " + plotStatus);
            }

            // 2. Verify new owner exists
            try (PreparedStatement ps = conn.prepareStatement(checkOwnerSql)) {
                ps.setInt(1, newOwnerId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new IllegalArgumentException("New Owner ID " + newOwnerId + " does not exist.");
                    }
                }
            }

            // 3. Verify new owner differs from current owner
            if (currentOwnerId == newOwnerId) {
                throw new IllegalArgumentException("New owner cannot be the same as the current owner.");
            }

            // 4. Insert immutable transfer history row
            int generatedTransferId;
            try (PreparedStatement ps = conn.prepareStatement(insertHistorySql, Statement.RETURN_GENERATED_KEYS)) {
                ps.setInt(1, plotId);
                ps.setInt(2, currentOwnerId);
                ps.setInt(3, newOwnerId);
                ps.setDate(4, Date.valueOf(transferDate.trim()));
                ps.setString(5, transferReason.trim());
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (!keys.next()) {
                        throw new SQLException("Failed to generate transfer ID.");
                    }
                    generatedTransferId = keys.getInt(1);
                }
            }

            // 5. Update current owner on the plot
            try (PreparedStatement ps = conn.prepareStatement(updatePlotOwnerSql)) {
                ps.setInt(1, newOwnerId);
                ps.setInt(2, plotId);
                ps.executeUpdate();
            }

            // 6. Commit both changes atomically
            conn.commit();

            Transfer created = new Transfer();
            created.setTransferId(generatedTransferId);
            created.setPlotId(plotId);
            created.setPreviousOwnerId(currentOwnerId);
            created.setNewOwnerId(newOwnerId);
            created.setTransferDate(transferDate.trim());
            created.setTransferReason(transferReason.trim());
            created.setTransferStatus("Completed");
            return created;

        } catch (Exception ex) {
            // 7. Roll back all changes if any step fails
            if (conn != null) {
                try {
                    conn.rollback();
                } catch (SQLException ignored) {
                }
            }
            if (ex instanceof SQLException sqlEx) {
                throw sqlEx;
            }
            if (ex instanceof RuntimeException runEx) {
                throw runEx;
            }
            throw new SQLException("Transfer failed and was rolled back: " + ex.getMessage(), ex);
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {
                }
            }
        }
    }
}
