package com.landregistry.service;

import com.landregistry.dao.OwnerDAO;
import com.landregistry.dao.PlotDAO;
import com.landregistry.model.Plot;

import java.sql.SQLException;
import java.util.List;

public class PlotService {
    private final PlotDAO plotDAO = new PlotDAO();
    private final OwnerDAO ownerDAO = new OwnerDAO();

    public List<Plot> getAllPlots() throws SQLException {
        return plotDAO.findAll();
    }

    public List<Plot> searchPlots(String plotId, String surveyNumber, String ownerName,
                                  String village, String taluk, String district) throws SQLException {
        return plotDAO.search(plotId, surveyNumber, ownerName, village, taluk, district);
    }

    public Plot createPlot(Plot plot) throws SQLException {
        validatePlot(plot, null, true);
        return plotDAO.insert(plot);
    }

    public Plot updatePlot(int plotId, Plot plot) throws SQLException {
        Plot existing = plotDAO.findById(plotId);
        if (existing == null) {
            throw new IllegalArgumentException("Plot ID " + plotId + " not found.");
        }
        plot.setPlotId(plotId);
        plot.setOwnerId(existing.getOwnerId());
        validatePlot(plot, plotId, false);
        plotDAO.update(plot);
        return plot;
    }

    public void deletePlot(int plotId) throws SQLException {
        Plot existing = plotDAO.findById(plotId);
        if (existing == null) {
            throw new IllegalArgumentException("Plot ID " + plotId + " not found.");
        }
        if (plotDAO.countTransfersForPlot(plotId) > 0) {
            throw new IllegalStateException("Cannot delete a plot with ownership transfer history. Mark it Archived instead.");
        }
        plotDAO.delete(plotId);
    }

    private void validatePlot(Plot plot, Integer excludeId, boolean checkOwner) throws SQLException {
        if (plot == null) {
            throw new IllegalArgumentException("Plot details are required.");
        }
        if (plot.getSurveyNumber() == null || plot.getSurveyNumber().trim().length() < 3) {
            throw new IllegalArgumentException("Survey number is required.");
        }
        String normalizedSurvey = plot.getSurveyNumber().trim().toUpperCase();
        if (plotDAO.existsBySurveyExcludingId(normalizedSurvey, excludeId)) {
            throw new IllegalStateException("Survey number " + normalizedSurvey + " is already registered.");
        }
        plot.setSurveyNumber(normalizedSurvey);

        if (checkOwner && ownerDAO.findById(plot.getOwnerId()) == null) {
            throw new IllegalArgumentException("Referenced owner ID " + plot.getOwnerId() + " does not exist.");
        }
        if (plot.getLandArea() <= 0) {
            throw new IllegalArgumentException("Land area must be greater than zero.");
        }
        if (plot.getVillage() == null || plot.getVillage().isBlank() ||
            plot.getTaluk() == null || plot.getTaluk().isBlank() ||
            plot.getDistrict() == null || plot.getDistrict().isBlank() ||
            plot.getState() == null || plot.getState().isBlank()) {
            throw new IllegalArgumentException("Village, taluk, district, and state are required.");
        }
        if (plot.getRegistrationDate() == null || plot.getRegistrationDate().isBlank()) {
            throw new IllegalArgumentException("Registration date is required.");
        }
        if (plot.getStatus() == null || plot.getStatus().isBlank()) {
            plot.setStatus("Active");
        }
    }
}
