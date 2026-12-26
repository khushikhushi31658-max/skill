-- =====================================================================
-- LAND REGISTRY - LAND RECORDS MANAGEMENT SYSTEM
-- MySQL 8.x Database Schema & Demonstration Seed Data
-- Database Name: land_records_db
-- =====================================================================

CREATE DATABASE IF NOT EXISTS land_records_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE land_records_db;

-- ---------------------------------------------------------------------
-- 1. ADMINISTRATORS TABLE (Supporting table for Authentication)
-- Passwords are stored strictly as SHA-256 hex digests (or salted hashes)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash CHAR(64) NOT NULL,
    salt VARCHAR(32) NOT NULL DEFAULT '',
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(60) NOT NULL DEFAULT 'Administrator',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. OWNERS TABLE (Core Table 1)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS owners (
    owner_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    mobile_number VARCHAR(15) NOT NULL UNIQUE,
    email VARCHAR(150) NULL,
    address TEXT NOT NULL,
    registration_date DATE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_owners_full_name (full_name),
    INDEX idx_owners_mobile (mobile_number)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. PLOTS TABLE (Core Table 2)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plots (
    plot_id INT AUTO_INCREMENT PRIMARY KEY,
    survey_number VARCHAR(60) NOT NULL UNIQUE,
    owner_id INT NOT NULL,
    land_area DECIMAL(12, 2) NOT NULL,
    area_unit ENUM('Sq. Ft.', 'Sq. Meters', 'Acres', 'Hectares', 'Guntas') NOT NULL,
    land_type ENUM('Agricultural', 'Residential', 'Commercial', 'Industrial', 'Institutional') NOT NULL,
    village VARCHAR(100) NOT NULL,
    taluk VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    registration_date DATE NOT NULL,
    land_description TEXT NULL,
    status ENUM('Active', 'Under Dispute', 'Restricted', 'Archived') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_plot_area_positive CHECK (land_area > 0),
    CONSTRAINT fk_plots_owner FOREIGN KEY (owner_id)
        REFERENCES owners(owner_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    INDEX idx_plots_village (village),
    INDEX idx_plots_taluk (taluk),
    INDEX idx_plots_district (district),
    INDEX idx_plots_land_type (land_type),
    INDEX idx_plots_status (status)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. TRANSFERS TABLE (Core Table 3 - Immutable Audit Ledger)
-- Never delete or overwrite historical rows in this table.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transfers (
    transfer_id INT AUTO_INCREMENT PRIMARY KEY,
    plot_id INT NOT NULL,
    previous_owner_id INT NOT NULL,
    new_owner_id INT NOT NULL,
    transfer_date DATE NOT NULL,
    transfer_reason VARCHAR(255) NOT NULL,
    transfer_status ENUM('Completed', 'Verified', 'Rolled Back') NOT NULL DEFAULT 'Completed',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_transfer_distinct_owners CHECK (previous_owner_id <> new_owner_id),
    CONSTRAINT fk_transfers_plot FOREIGN KEY (plot_id)
        REFERENCES plots(plot_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_transfers_prev_owner FOREIGN KEY (previous_owner_id)
        REFERENCES owners(owner_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_transfers_new_owner FOREIGN KEY (new_owner_id)
        REFERENCES owners(owner_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    INDEX idx_transfers_plot_id (plot_id),
    INDEX idx_transfers_date (transfer_date),
    INDEX idx_transfers_status (transfer_status)
) ENGINE=InnoDB;

-- =====================================================================
-- SAMPLE DEMONSTRATION DATA
-- =====================================================================

-- Default Administrator: username = admin | password = admin123
-- Hash below is SHA-256('admin123') with empty salt for initial setup;
-- AuthService supports salted SHA-256 for newly created accounts.
INSERT IGNORE INTO admins (username, password_hash, salt, full_name, role) VALUES
('admin', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', '', 'District Land Registrar', 'Administrator');

INSERT IGNORE INTO owners (owner_id, full_name, date_of_birth, gender, mobile_number, email, address, registration_date) VALUES
(1001, 'Rajeshwari Kulkarni', '1978-04-12', 'Female', '9845012341', 'rajeshwari.kulkarni@example.in', '14, Vidyanagar Cross, Hubballi', '2024-01-18'),
(1002, 'Mahesh Gowda', '1982-11-03', 'Male', '9900234512', 'mahesh.gowda@example.in', '28, Lake View Road, Mandya', '2024-02-09'),
(1003, 'Ananya Deshmukh', '1991-07-25', 'Female', '9741122334', 'ananya.deshmukh@example.in', '7, Shivaji Colony, Belagavi', '2024-03-14'),
(1004, 'Suresh Nair', '1974-09-19', 'Male', '9448098765', 'suresh.nair@example.in', '52, Temple Street, Mysuru', '2024-05-02'),
(1005, 'Kavitha Reddy', '1986-01-30', 'Female', '9611554433', 'kavitha.reddy@example.in', '103, Ring Road Layout, Tumakuru', '2024-06-21'),
(1006, 'Prakash Shetty', '1979-12-08', 'Male', '9880776655', 'prakash.shetty@example.in', '19, Kadri Hills, Mangaluru', '2024-08-11'),
(1007, 'Deepika Joshi', '1994-03-16', 'Female', '9980112299', 'deepika.joshi@example.in', '41, College Road, Dharwad', '2024-10-05'),
(1008, 'Vikram Rao', '1988-08-22', 'Male', '9535443322', 'vikram.rao@example.in', '9, Station Main Road, Hassan', '2025-01-14');

INSERT IGNORE INTO plots (plot_id, survey_number, owner_id, land_area, area_unit, land_type, village, taluk, district, state, registration_date, land_description, status) VALUES
(2001, 'SY-104/2A', 1001, 2400.00, 'Sq. Ft.', 'Residential', 'Kundgol', 'Kundgol', 'Dharwad', 'Karnataka', '2024-02-12', 'Corner residential site with 30ft north approach road and clear boundary stones.', 'Active'),
(2002, 'SY-48/1B', 1002, 4.50, 'Acres', 'Agricultural', 'Maddur', 'Maddur', 'Mandya', 'Karnataka', '2024-03-04', 'Irrigated canal-fed agricultural land currently under sugarcane cultivation.', 'Active'),
(2003, 'SY-219/3', 1003, 1850.00, 'Sq. Ft.', 'Commercial', 'Hindalga', 'Belagavi', 'Belagavi', 'Karnataka', '2024-04-19', 'Roadside commercial parcel zoned for ground-plus-two retail construction.', 'Active'),
(2004, 'SY-77/4A', 1004, 3.25, 'Acres', 'Agricultural', 'Nanjangud', 'Nanjangud', 'Mysuru', 'Karnataka', '2024-05-27', 'Fertile red-soil dryland plot bordering eastern panchayat drainage channel.', 'Under Dispute'),
(2005, 'SY-156/1', 1005, 620.00, 'Sq. Meters', 'Industrial', 'Vasanthnarasapura', 'Tumakuru', 'Tumakuru', 'Karnataka', '2024-07-08', 'Light-industrial shed plot inside designated manufacturing estate.', 'Active'),
(2006, 'SY-312/5C', 1006, 3200.00, 'Sq. Ft.', 'Residential', 'Surathkal', 'Mangaluru', 'Dakshina Kannada', 'Karnataka', '2024-08-29', 'Level residential parcel near coastal highway junction with municipal water access.', 'Active'),
(2007, 'SY-88/2', 1007, 1.80, 'Hectares', 'Institutional', 'Kelageri', 'Dharwad', 'Dharwad', 'Karnataka', '2024-10-22', 'Approved educational trust campus plot with survey demarcation completed.', 'Active'),
(2008, 'SY-12/6D', 1008, 22.00, 'Guntas', 'Residential', 'Arsikere', 'Arsikere', 'Hassan', 'Karnataka', '2025-02-01', 'Converted residential layout plot with approved panchayat khata extract.', 'Active'),
(2009, 'SY-405/1A', 1001, 2.00, 'Acres', 'Agricultural', 'Kundgol', 'Kundgol', 'Dharwad', 'Karnataka', '2025-03-11', 'Black-soil rainfed agricultural holding adjacent to village cart track.', 'Active'),
(2010, 'SY-291/8B', 1003, 1500.00, 'Sq. Ft.', 'Commercial', 'Hindalga', 'Belagavi', 'Belagavi', 'Karnataka', '2025-04-06', 'Compact office site with eastern frontage and existing electricity pole.', 'Restricted');

INSERT IGNORE INTO transfers (transfer_id, plot_id, previous_owner_id, new_owner_id, transfer_date, transfer_reason, transfer_status) VALUES
(3001, 2001, 1004, 1001, '2024-06-15', 'Registered Sale Deed', 'Completed'),
(3002, 2003, 1002, 1003, '2024-09-02', 'Family Partition Deed', 'Verified'),
(3003, 2006, 1005, 1006, '2024-11-18', 'Registered Sale Deed', 'Completed'),
(3004, 2007, 1001, 1007, '2025-01-24', 'Gift Deed Transfer', 'Verified'),
(3005, 2008, 1006, 1008, '2025-02-28', 'Inheritance Succession', 'Completed'),
(3006, 2010, 1004, 1003, '2025-04-14', 'Registered Sale Deed', 'Completed');
