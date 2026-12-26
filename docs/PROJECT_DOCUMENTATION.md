# LAND REGISTRY — Land Records Management System
## College Skill Development Project Report

---

### 1. Introduction
**LAND REGISTRY** is a digital land records management system designed for educational demonstration by 5th-semester Computer Science Engineering students. It digitizes landowner registration, plot cataloging, advanced record search, permanent ownership transfer tracking, and report export using **Java 21**, **JDBC**, **MySQL 8.x**, and a modern **React** web interface.

### 2. Problem Statement
Traditional paper-based land ledgers are prone to physical degradation, duplicate survey allocations, slow lookup times, opaque ownership histories, and manual transfer errors where the plot's current owner and historical deed register fall out of sync.

### 3. Objectives
- Maintain accurate digital records of landowners and land parcels in a normalized MySQL relational database.
- Prevent SQL injection and unauthorized access via `PreparedStatement`, hashed passwords, and Bearer token sessions.
- Execute land ownership transfers inside atomic JDBC transactions (`commit` / `rollback`) so plot ownership and history remain permanently synchronized.
- Provide fast multi-field search, analytics charts, and exportable CSV/PDF reports.

### 4. Existing System vs. Proposed System
| Aspect | Existing Manual System | Proposed Digital System |
| :--- | :--- | :--- |
| Record Storage | Paper registers & physical files | Normalized MySQL 8 (`land_records_db`) |
| Duplicate Prevention | Manual verification | `UNIQUE` constraints on `survey_number` and `mobile_number` |
| Ownership Transfer | Separate manual ledger updates | Single atomic JDBC transaction with automatic rollback |
| Record Search | Hours of manual scanning | Indexed SQL multi-field search in milliseconds |
| Reporting | Manual compilation | Instant CSV download and printable PDF reports |

### 5. Hardware & Software Requirements
- **Hardware:** Dual-core CPU or higher, 4 GB RAM minimum (8 GB recommended), 2 GB free disk space.
- **Software:** Java JDK 21, Apache Maven 3.9+, MySQL Server 8.x, MySQL Workbench, Node.js 20+ (for React frontend), modern web browser.

### 6. System Architecture
```mermaid
flowchart LR
    UI["React Web Frontend\n(White/Navy/Green Portal)"] -->|REST JSON + Bearer Token| API["Java 21 HttpServer\nControllers"]
    API --> SVC["Service Layer\nValidation & Transactions"]
    SVC --> DAO["DAO Layer\nPreparedStatement SQL"]
    DAO -->|JDBC Driver| DB[("MySQL 8.x\nland_records_db")]
```

### 7. Entity-Relationship (ER) Diagram
```mermaid
erDiagram
    ADMINS {
        int admin_id PK
        varchar username UK
        char password_hash
        varchar salt
        varchar full_name
        varchar role
    }
    OWNERS {
        int owner_id PK
        varchar full_name
        date date_of_birth
        enum gender
        varchar mobile_number UK
        varchar email
        text address
        date registration_date
    }
    PLOTS {
        int plot_id PK
        varchar survey_number UK
        int owner_id FK
        decimal land_area
        enum area_unit
        enum land_type
        varchar village
        varchar taluk
        varchar district
        varchar state
        date registration_date
        text land_description
        enum status
    }
    TRANSFERS {
        int transfer_id PK
        int plot_id FK
        int previous_owner_id FK
        int new_owner_id FK
        date transfer_date
        varchar transfer_reason
        enum transfer_status
    }
    OWNERS ||--o{ PLOTS : owns
    PLOTS ||--o{ TRANSFERS : records
    OWNERS ||--o{ TRANSFERS : transfers_from
    OWNERS ||--o{ TRANSFERS : transfers_to
```

### 8. Database Schema Summary
- **`admins`**: Stores administrator credentials with SHA-256 `password_hash` and optional `salt`.
- **`owners`**: Stores landowner profiles with unique `mobile_number` and indexes on `full_name` and `mobile_number`.
- **`plots`**: Stores land parcel records referencing `owners(owner_id)` (`ON DELETE RESTRICT`), unique `survey_number`, positive `land_area` check constraint, and indexes on location and classification columns.
- **`transfers`**: Permanent audit ledger referencing `plots`, previous `owners`, and new `owners`, with `CHECK (previous_owner_id <> new_owner_id)`.

### 9. Data Flow Diagrams (DFD)

#### DFD Level 0 (Context Diagram)
```mermaid
flowchart LR
    Admin([Administrator]) -->|Credentials, Owner/Plot Data, Transfer Requests| SYS[Land Records\nManagement System]
    SYS -->|Stats, Records, History, CSV/PDF Reports| Admin
```

#### DFD Level 1
```mermaid
flowchart TB
    Admin([Administrator]) --> P1[1.0 Authenticate Admin]
    P1 --> D1[(admins)]
    Admin --> P2[2.0 Manage Owners]
    P2 --> D2[(owners)]
    Admin --> P3[3.0 Manage Plots]
    P3 --> D3[(plots)]
    Admin --> P4[4.0 Execute Ownership Transfer]
    P4 --> D3
    P4 --> D4[(transfers)]
    Admin --> P5[5.0 Search & Generate Reports]
    D2 --> P5
    D3 --> P5
    D4 --> P5
```

### 10. Use Case Diagram
```mermaid
flowchart LR
    Admin([Administrator])
    Admin --> UC1(Login / Logout)
    Admin --> UC2(View Dashboard & Charts)
    Admin --> UC3(Manage Owners CRUD)
    Admin --> UC4(Manage Plots CRUD)
    Admin --> UC5(Execute Atomic Ownership Transfer)
    Admin --> UC6(Search Land Records)
    Admin --> UC7(View Transfer History)
    Admin --> UC8(Export CSV / Print PDF Reports)
    Admin --> UC9(Configure Java API Settings)
```

### 11. Module Descriptions
1. **Authentication Module:** Validates credentials against hashed values in MySQL and issues expiring Bearer session tokens.
2. **Dashboard Module:** Aggregates live counts (`totalRegisteredPlots`, `totalLandowners`, `totalLandTransfers`, `totalAvailablePlots`) with land-type and quarterly transfer charts.
3. **Owner Management:** Full CRUD with 10-digit mobile regex, email validation, duplicate mobile prevention, and deletion protection if referenced by plots or transfers.
4. **Plot Management:** Full CRUD with unique survey number normalization, positive area enforcement, status tracking, and land type filtering.
5. **Ownership Transfer:** Implements row-level locking (`SELECT ... FOR UPDATE`), validates distinct owners and `Active` status, inserts immutable history, updates `plots.owner_id`, and commits or rolls back atomically.
6. **Land Search:** Parameterized multi-field search joining `plots` and `owners`.
7. **Transfer History:** Chronological immutable audit table with search and status filtering.
8. **Reports:** Generates 6 report views (Complete Land Records, Owner Details, Village-Wise, Transfers, Agricultural Land, Residential Land) with CSV export and print/PDF support.

### 12. Test Cases
| ID | Scenario | Input | Expected Result |
| :--- | :--- | :--- | :--- |
| TC-01 | Valid Admin Login | `admin` / `admin123` | 200 OK with Bearer token; dashboard opens |
| TC-02 | Invalid Login | `admin` / `wrong` | 401 error message shown; access denied |
| TC-03 | Add Valid Owner | Name, 10-digit mobile, DOB, address | Saved to `owners`, visible in table |
| TC-04 | Duplicate Owner Mobile | Existing 10-digit number | Rejected with 409 conflict / validation error |
| TC-05 | Delete Owner With Plots | Owner owning Plot #2001 | Blocked with referential integrity message |
| TC-06 | Register Valid Plot | Unique `SY-512/1A`, valid owner, area > 0 | Saved to `plots` table |
| TC-07 | Duplicate Survey Number | Existing `SY-104/2A` | Rejected before insert |
| TC-08 | Update Plot Area | Edit Plot #2001 area | Updated in `plots`; `owner_id` unchanged |
| TC-09 | Atomic Ownership Transfer | Active plot, different new owner | `transfers` row added & `plots.owner_id` updated |
| TC-10 | Same-Owner Transfer | `newOwnerId == currentOwnerId` | Rejected & transaction rolled back |
| TC-11 | Disputed Plot Transfer | Plot with `Under Dispute` status | Blocked before commit |
| TC-12 | Multi-Field Search | Village = `Kundgol`, Type = `Agricultural` | Returns matching records only |

### 13. Future Enhancements
- Role-based multi-officer approvals (Revenue Inspector + Tahsildar).
- GIS / polygon parcel boundary mapping integration.
- Digital document upload (sale deed PDF attachments).
- Server-side automated PDF generation via OpenPDF inside Java.

### 14. Conclusion
The **LAND REGISTRY** project demonstrates end-to-end relational database engineering with **Java 21**, **JDBC**, and **MySQL 8.x**, showcasing prepared statements, referential integrity, atomic transaction management with rollback, secure password hashing, and a responsive government-style web portal.
