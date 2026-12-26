package com.landregistry.dao;

import com.landregistry.config.DatabaseConnection;
import com.landregistry.model.Plot;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class PlotDAO {

    public List<Plot> findAll() throws SQLException {
        String sql = "SELECT plot_id, survey_number, owner_id, land_area, area_unit, land_type, " +
                     "village, taluk, district, state, registration_date, land_description, status " +
                     "FROM plots ORDER BY plot_id DESC";
        List<Plot> plots = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                plots.add(mapRow(rs));
            }
        }
        return plots;
    }

    public Plot findById(int plotId) throws SQLException {
        String sql = "SELECT plot_id, survey_number, owner_id, land_area, area_unit, land_type, " +
                     "village, taluk, district, state, registration_date, land_description, status " +
                     "FROM plots WHERE plot_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, plotId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapRow(rs) : null;
            }
        }
    }

    public boolean existsBySurveyExcludingId(String surveyNumber, Integer excludePlotId) throws SQLException {
        String sql = excludePlotId == null
            ? "SELECT COUNT(*) FROM plots WHERE survey_number = ?"
            : "SELECT COUNT(*) FROM plots WHERE survey_number = ? AND plot_id <> ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, surveyNumber);
            if (excludePlotId != null) {
                ps.setInt(2, excludePlotId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    public List<Plot> search(String plotId, String surveyNumber, String ownerName, String village, String taluk, String district)
            throws SQLException {
        StringBuilder sql = new StringBuilder(
            "SELECT p.plot_id, p.survey_number, p.owner_id, p.land_area, p.area_unit, p.land_type, " +
            "p.village, p.taluk, p.district, p.state, p.registration_date, p.land_description, p.status " +
            "FROM plots p INNER JOIN owners o ON p.owner_id = o.owner_id WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();

        if (plotId != null && !plotId.isBlank()) {
            sql.append(" AND CAST(p.plot_id AS CHAR) LIKE ?");
            params.add("%" + plotId.trim() + "%");
        }
        if (surveyNumber != null && !surveyNumber.isBlank()) {
            sql.append(" AND LOWER(p.survey_number) LIKE ?");
            params.add("%" + surveyNumber.trim().toLowerCase() + "%");
        }
        if (ownerName != null && !ownerName.isBlank()) {
            sql.append(" AND LOWER(o.full_name) LIKE ?");
            params.add("%" + ownerName.trim().toLowerCase() + "%");
        }
        if (village != null && !village.isBlank()) {
            sql.append(" AND LOWER(p.village) LIKE ?");
            params.add("%" + village.trim().toLowerCase() + "%");
        }
        if (taluk != null && !taluk.isBlank()) {
            sql.append(" AND LOWER(p.taluk) LIKE ?");
            params.add("%" + taluk.trim().toLowerCase() + "%");
        }
        if (district != null && !district.isBlank()) {
            sql.append(" AND LOWER(p.district) LIKE ?");
            params.add("%" + district.trim().toLowerCase() + "%");
        }
        sql.append(" ORDER BY p.plot_id DESC");

        List<Plot> results = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    results.add(mapRow(rs));
                }
            }
        }
        return results;
    }

    public Plot insert(Plot plot) throws SQLException {
        String sql = "INSERT INTO plots (survey_number, owner_id, land_area, area_unit, land_type, " +
                     "village, taluk, district, state, registration_date, land_description, status) " +
                     "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, plot.getSurveyNumber());
            ps.setInt(2, plot.getOwnerId());
            ps.setDouble(3, plot.getLandArea());
            ps.setString(4, plot.getAreaUnit());
            ps.setString(5, plot.getLandType());
            ps.setString(6, plot.getVillage());
            ps.setString(7, plot.getTaluk());
            ps.setString(8, plot.getDistrict());
            ps.setString(9, plot.getState());
            ps.setDate(10, Date.valueOf(plot.getRegistrationDate()));
            ps.setString(11, plot.getLandDescription());
            ps.setString(12, plot.getStatus());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    plot.setPlotId(keys.getInt(1));
                }
            }
            return plot;
        }
    }

    public boolean update(Plot plot) throws SQLException {
        // Note: owner_id is intentionally excluded from standard edits; ownership must change via TransferService.
        String sql = "UPDATE plots SET survey_number = ?, land_area = ?, area_unit = ?, land_type = ?, " +
                     "village = ?, taluk = ?, district = ?, state = ?, registration_date = ?, " +
                     "land_description = ?, status = ? WHERE plot_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, plot.getSurveyNumber());
            ps.setDouble(2, plot.getLandArea());
            ps.setString(3, plot.getAreaUnit());
            ps.setString(4, plot.getLandType());
            ps.setString(5, plot.getVillage());
            ps.setString(6, plot.getTaluk());
            ps.setString(7, plot.getDistrict());
            ps.setString(8, plot.getState());
            ps.setDate(9, Date.valueOf(plot.getRegistrationDate()));
            ps.setString(10, plot.getLandDescription());
            ps.setString(11, plot.getStatus());
            ps.setInt(12, plot.getPlotId());
            return ps.executeUpdate() > 0;
        }
    }

    public int countTransfersForPlot(int plotId) throws SQLException {
        String sql = "SELECT COUNT(*) FROM transfers WHERE plot_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, plotId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        }
    }

    public boolean delete(int plotId) throws SQLException {
        String sql = "DELETE FROM plots WHERE plot_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, plotId);
            return ps.executeUpdate() > 0;
        }
    }

    public int countAll() throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM plots");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    public int countByStatus(String status) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM plots WHERE status = ?")) {
            ps.setString(1, status);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        }
    }

    private Plot mapRow(ResultSet rs) throws SQLException {
        Plot p = new Plot();
        p.setPlotId(rs.getInt("plot_id"));
        p.setSurveyNumber(rs.getString("survey_number"));
        p.setOwnerId(rs.getInt("owner_id"));
        p.setLandArea(rs.getDouble("land_area"));
        p.setAreaUnit(rs.getString("area_unit"));
        p.setLandType(rs.getString("land_type"));
        p.setVillage(rs.getString("village"));
        p.setTaluk(rs.getString("taluk"));
        p.setDistrict(rs.getString("district"));
        p.setState(rs.getString("state"));
        p.setRegistrationDate(rs.getDate("registration_date").toString());
        String desc = rs.getString("land_description");
        p.setLandDescription(desc == null ? "" : desc);
        p.setStatus(rs.getString("status"));
        return p;
    }
}
