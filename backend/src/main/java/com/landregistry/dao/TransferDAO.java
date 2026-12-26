package com.landregistry.dao;

import com.landregistry.config.DatabaseConnection;
import com.landregistry.model.Transfer;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class TransferDAO {

    public List<Transfer> findAll() throws SQLException {
        String sql = "SELECT transfer_id, plot_id, previous_owner_id, new_owner_id, transfer_date, transfer_reason, transfer_status " +
                     "FROM transfers ORDER BY transfer_date DESC, transfer_id DESC";
        List<Transfer> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapRow(rs));
            }
        }
        return list;
    }

    public List<Transfer> findByPlotId(int plotId) throws SQLException {
        String sql = "SELECT transfer_id, plot_id, previous_owner_id, new_owner_id, transfer_date, transfer_reason, transfer_status " +
                     "FROM transfers WHERE plot_id = ? ORDER BY transfer_date DESC, transfer_id DESC";
        List<Transfer> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, plotId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public int countAll() throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM transfers");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    private Transfer mapRow(ResultSet rs) throws SQLException {
        Transfer t = new Transfer();
        t.setTransferId(rs.getInt("transfer_id"));
        t.setPlotId(rs.getInt("plot_id"));
        t.setPreviousOwnerId(rs.getInt("previous_owner_id"));
        t.setNewOwnerId(rs.getInt("new_owner_id"));
        t.setTransferDate(rs.getDate("transfer_date").toString());
        t.setTransferReason(rs.getString("transfer_reason"));
        t.setTransferStatus(rs.getString("transfer_status"));
        return t;
    }
}
