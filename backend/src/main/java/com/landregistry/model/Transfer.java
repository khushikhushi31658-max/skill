package com.landregistry.model;

public class Transfer {
    private int transferId;
    private int plotId;
    private int previousOwnerId;
    private int newOwnerId;
    private String transferDate;
    private String transferReason;
    private String transferStatus;

    public Transfer() {
    }

    public int getTransferId() { return transferId; }
    public void setTransferId(int transferId) { this.transferId = transferId; }

    public int getPlotId() { return plotId; }
    public void setPlotId(int plotId) { this.plotId = plotId; }

    public int getPreviousOwnerId() { return previousOwnerId; }
    public void setPreviousOwnerId(int previousOwnerId) { this.previousOwnerId = previousOwnerId; }

    public int getNewOwnerId() { return newOwnerId; }
    public void setNewOwnerId(int newOwnerId) { this.newOwnerId = newOwnerId; }

    public String getTransferDate() { return transferDate; }
    public void setTransferDate(String transferDate) { this.transferDate = transferDate; }

    public String getTransferReason() { return transferReason; }
    public void setTransferReason(String transferReason) { this.transferReason = transferReason; }

    public String getTransferStatus() { return transferStatus; }
    public void setTransferStatus(String transferStatus) { this.transferStatus = transferStatus; }
}
