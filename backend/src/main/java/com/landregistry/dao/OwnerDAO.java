package com.landregistry.dao;

import com.landregistry.config.DatabaseConnection;
import com.landregistry.model.Owner;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class OwnerDAO {

    public List<Owner> findAll() throws SQLException {
        String sql = "SELECT owner_id, full_name, date_of_birth, gender, mobile_number, email, address, registration_date " +
                     "FROM owners ORDER BY owner_id DESC";
        List<Owner> owners = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                owners.add(mapRow(rs));
            }
        }
        return owners;
    }

    public Owner findById(int ownerId) throws SQLException {
        String sql = "SELECT owner_id, full_name, date_of_birth, gender, mobile_number, email, address, registration_date " +
                     "FROM owners WHERE owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, ownerId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public boolean existsByMobileExcludingId(String mobileNumber, Integer excludeOwnerId) throws SQLException {
        String sql = excludeOwnerId == null
            ? "SELECT COUNT(*) FROM owners WHERE mobile_number = ?"
            : "SELECT COUNT(*) FROM owners WHERE mobile_number = ? AND owner_id <> ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, mobileNumber);
            if (excludeOwnerId != null) {
                ps.setInt(2, excludeOwnerId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    public Owner insert(Owner owner) throws SQLException {
        String sql = "INSERT INTO owners (full_name, date_of_birth, gender, mobile_number, email, address, registration_date) " +
                     "VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, owner.getFullName());
            ps.setDate(2, Date.valueOf(owner.getDateOfBirth()));
            ps.setString(3, owner.getGender());
            ps.setString(4, owner.getMobileNumber());
            ps.setString(5, owner.getEmail() == null || owner.getEmail().isBlank() ? null : owner.getEmail());
            ps.setString(6, owner.getAddress());
            ps.setDate(7, Date.valueOf(owner.getRegistrationDate()));
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    owner.setOwnerId(keys.getInt(1));
                }
            }
            return owner;
        }
    }

    public boolean update(Owner owner) throws SQLException {
        String sql = "UPDATE owners SET full_name = ?, date_of_birth = ?, gender = ?, mobile_number = ?, " +
                     "email = ?, address = ?, registration_date = ? WHERE owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, owner.getFullName());
            ps.setDate(2, Date.valueOf(owner.getDateOfBirth()));
            ps.setString(3, owner.getGender());
            ps.setString(4, owner.getMobileNumber());
            ps.setString(5, owner.getEmail() == null || owner.getEmail().isBlank() ? null : owner.getEmail());
            ps.setString(6, owner.getAddress());
            ps.setDate(7, Date.valueOf(owner.getRegistrationDate()));
            ps.setInt(8, owner.getOwnerId());
            return ps.executeUpdate() > 0;
        }
    }

    public int countPlotsOwned(int ownerId) throws SQLException {
        String sql = "SELECT COUNT(*) FROM plots WHERE owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, ownerId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        }
    }

    public int countTransfersForOwner(int ownerId) throws SQLException {
        String sql = "SELECT COUNT(*) FROM transfers WHERE previous_owner_id = ? OR new_owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, ownerId);
            ps.setInt(2, ownerId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        }
    }

    public boolean delete(int ownerId) throws SQLException {
        String sql = "DELETE FROM owners WHERE owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, ownerId);
            return ps.executeUpdate() > 0;
        }
    }

    public int countAll() throws SQLException {
        String sql = "SELECT COUNT(*) FROM owners";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    private Owner mapRow(ResultSet rs) throws SQLException {
        Owner owner = new Owner();
        owner.setOwnerId(rs.getInt("owner_id"));
        owner.setFullName(rs.getString("full_name"));
        owner.setDateOfBirth(rs.getDate("date_of_birth").toString());
        owner.setGender(rs.getString("gender"));
        owner.setMobileNumber(rs.getString("mobile_number"));
        String email = rs.getString("email");
        owner.setEmail(email == null ? "" : email);
        owner.setAddress(rs.getString("address"));
        owner.setRegistrationDate(rs.getDate("registration_date").toString());
        return owner;
    }
}
