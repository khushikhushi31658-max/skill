package com.landregistry.model;

public class Plot {
    private int plotId;
    private String surveyNumber;
    private int ownerId;
    private double landArea;
    private String areaUnit;
    private String landType;
    private String village;
    private String taluk;
    private String district;
    private String state;
    private String registrationDate;
    private String landDescription;
    private String status;

    public Plot() {
    }

    public int getPlotId() { return plotId; }
    public void setPlotId(int plotId) { this.plotId = plotId; }

    public String getSurveyNumber() { return surveyNumber; }
    public void setSurveyNumber(String surveyNumber) { this.surveyNumber = surveyNumber; }

    public int getOwnerId() { return ownerId; }
    public void setOwnerId(int ownerId) { this.ownerId = ownerId; }

    public double getLandArea() { return landArea; }
    public void setLandArea(double landArea) { this.landArea = landArea; }

    public String getAreaUnit() { return areaUnit; }
    public void setAreaUnit(String areaUnit) { this.areaUnit = areaUnit; }

    public String getLandType() { return landType; }
    public void setLandType(String landType) { this.landType = landType; }

    public String getVillage() { return village; }
    public void setVillage(String village) { this.village = village; }

    public String getTaluk() { return taluk; }
    public void setTaluk(String taluk) { this.taluk = taluk; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getRegistrationDate() { return registrationDate; }
    public void setRegistrationDate(String registrationDate) { this.registrationDate = registrationDate; }

    public String getLandDescription() { return landDescription; }
    public void setLandDescription(String landDescription) { this.landDescription = landDescription; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
