package com.landregistry.service;

import com.landregistry.dao.OwnerDAO;
import com.landregistry.model.Owner;

import java.sql.SQLException;
import java.util.List;
import java.util.regex.Pattern;

public class OwnerService {
    private static final Pattern MOBILE_PATTERN = Pattern.compile("^[0-9]{10}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final OwnerDAO ownerDAO = new OwnerDAO();

    public List<Owner> getAllOwners() throws SQLException {
        return ownerDAO.findAll();
    }

    public Owner createOwner(Owner owner) throws SQLException {
        validateOwner(owner, null);
        return ownerDAO.insert(owner);
    }

    public Owner updateOwner(int ownerId, Owner owner) throws SQLException {
        Owner existing = ownerDAO.findById(ownerId);
        if (existing == null) {
            throw new IllegalArgumentException("Owner ID " + ownerId + " not found.");
        }
        owner.setOwnerId(ownerId);
        validateOwner(owner, ownerId);
        ownerDAO.update(owner);
        return owner;
    }

    public void deleteOwner(int ownerId) throws SQLException {
        Owner existing = ownerDAO.findById(ownerId);
        if (existing == null) {
            throw new IllegalArgumentException("Owner ID " + ownerId + " not found.");
        }
        int plotsOwned = ownerDAO.countPlotsOwned(ownerId);
        if (plotsOwned > 0) {
            throw new IllegalStateException("Cannot delete owner who currently owns " + plotsOwned + " plot(s).");
        }
        int transferRefs = ownerDAO.countTransfersForOwner(ownerId);
        if (transferRefs > 0) {
            throw new IllegalStateException("Cannot delete owner referenced in historical transfer records.");
        }
        ownerDAO.delete(ownerId);
    }

    private void validateOwner(Owner owner, Integer excludeId) throws SQLException {
        if (owner == null) {
            throw new IllegalArgumentException("Owner details are required.");
        }
        if (owner.getFullName() == null || owner.getFullName().trim().length() < 3) {
            throw new IllegalArgumentException("Full name must be at least 3 characters.");
        }
        if (owner.getMobileNumber() == null || !MOBILE_PATTERN.matcher(owner.getMobileNumber().trim()).matches()) {
            throw new IllegalArgumentException("Mobile number must be exactly 10 digits.");
        }
        if (ownerDAO.existsByMobileExcludingId(owner.getMobileNumber().trim(), excludeId)) {
            throw new IllegalStateException("An owner with this mobile number already exists.");
        }
        if (owner.getEmail() != null && !owner.getEmail().isBlank() &&
            !EMAIL_PATTERN.matcher(owner.getEmail().trim()).matches()) {
            throw new IllegalArgumentException("Invalid email address format.");
        }
        if (owner.getAddress() == null || owner.getAddress().trim().length() < 5) {
            throw new IllegalArgumentException("Residential address is required.");
        }
        if (owner.getDateOfBirth() == null || owner.getDateOfBirth().isBlank()) {
            throw new IllegalArgumentException("Date of birth is required.");
        }
        if (owner.getRegistrationDate() == null || owner.getRegistrationDate().isBlank()) {
            throw new IllegalArgumentException("Registration date is required.");
        }
        owner.setFullName(owner.getFullName().trim());
        owner.setMobileNumber(owner.getMobileNumber().trim());
        owner.setAddress(owner.getAddress().trim());
    }
}
