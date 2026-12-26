package com.landregistry.dao;

import com.landregistry.config.DatabaseConnection;
import com.landregistry.model.AdminUser;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class AuthDAO {
    public AdminUser findByUsername(String username) throws SQLException {
        String sql = "SELECT admin_id, username, password_hash, salt, full_name, role FROM admins WHERE username = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }
                return new AdminUser(
                    rs.getInt("admin_id"),
                    rs.getString("username"),
                    rs.getString("password_hash"),
                    rs.getString("salt"),
                    rs.getString("full_name"),
                    rs.getString("role")
                );
            }
        }
    }
}
