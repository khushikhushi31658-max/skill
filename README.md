# LAND REGISTRY — Land Records Management System

A full-stack educational Skill Development Project built with **React**, a separate **Java 21 + JDBC REST backend (Maven)**, and a **MySQL 8.x** relational database.

> **Important Note on Environments**  
> The AI Studio cloud web preview runs only the React frontend (`Browser Preview Mode` using local storage). It does **not** run MySQL or Java. To execute real JDBC + MySQL persistence, run the `/database/land_records_db.sql` script and `/backend/` Maven server on your local machine, then switch the app's **Settings** page to **Live Java + MySQL API** mode (`http://localhost:8080/api`).

---

## Project Structure

```text
├── database/
│   └── land_records_db.sql              # Complete MySQL 8 schema + sample records
├── backend/                             # Separate Java 21 + JDBC Maven project
│   ├── pom.xml
│   └── src/main/
│       ├── resources/
│       │   └── db.properties.example    # Copy to db.properties locally
│       └── java/com/landregistry/
│           ├── Main.java                # Java 21 HttpServer entry point (port 8080)
│           ├── config/DatabaseConnection.java
│           ├── model/                   # AdminUser, Owner, Plot, Transfer
│           ├── dao/                     # PreparedStatement DAOs
│           ├── service/                 # Business logic + atomic TransferService
│           ├── controller/              # REST API controllers
│           └── util/                    # PasswordUtil, SessionManager, HttpUtil
├── src/                                 # React + TypeScript + Tailwind frontend
│   ├── services/api.ts                  # REST client for Java backend
│   ├── components/                      # All 13 views & shared dialogs
│   └── App.tsx
├── docs/
│   └── PROJECT_DOCUMENTATION.md         # Full college report & diagrams
└── README.md
```

---

## Prerequisites

- **Java JDK 21** (`java -version` / `javac -version`)
- **Apache Maven 3.9+** (`mvn -version`)
- **MySQL Server 8.x** + MySQL Workbench (`mysql --version`)
- **Node.js 20+** (for running the React frontend locally)

---

## Step 1: Set Up the MySQL Database

1. Open **MySQL Workbench** or terminal:
   ```bash
   mysql -u root -p < database/land_records_db.sql
   ```
2. Verify tables exist:
   ```sql
   USE land_records_db;
   SHOW TABLES;
   SELECT COUNT(*) FROM owners;
   SELECT COUNT(*) FROM plots;
   SELECT COUNT(*) FROM transfers;
   ```
3. Default demo admin login: **Username:** `admin` · **Password:** `admin123` (stored as a SHA-256 hash).

---

## Step 2: Configure & Run the Java 21 JDBC Backend

1. Copy the config template (never commit `db.properties`):
   ```bash
   cp backend/src/main/resources/db.properties.example backend/src/main/resources/db.properties
   ```
2. Edit `db.properties` with your local MySQL password (or set environment variables `DB_URL`, `DB_USER`, `DB_PASSWORD`).
3. Build and run:
   ```bash
   cd backend
   mvn compile exec:java
   ```
4. The REST API starts at `http://localhost:8080/api`.

---

## Step 3: Run the React Frontend

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, navigate to **Settings**, select **Live Java + MySQL API**, and click **Test Connection**.

---

## REST API Endpoints

| Group | Method | Endpoint | Purpose |
| :--- | :--- | :--- | :--- |
| Auth | `POST` | `/api/auth/login` | Authenticate administrator (returns Bearer token) |
| Auth | `POST` | `/api/auth/logout` | Invalidate active session token |
| Dashboard | `GET` | `/api/dashboard/stats` | Retrieve live counts from MySQL |
| Owners | `GET` | `/api/owners` | List all landowners |
| Owners | `POST` | `/api/owners` | Register new owner |
| Owners | `PUT` | `/api/owners/{id}` | Update owner details |
| Owners | `DELETE` | `/api/owners/{id}` | Delete eligible owner (blocked if referenced) |
| Plots | `GET` | `/api/plots` | List all registered plots |
| Plots | `POST` | `/api/plots` | Register new plot (unique survey number) |
| Plots | `PUT` | `/api/plots/{id}` | Update plot details |
| Plots | `DELETE` | `/api/plots/{id}` | Delete eligible plot (blocked if history exists) |
| Transfers | `GET` | `/api/transfers` | List permanent transfer history |
| Transfers | `POST` | `/api/transfers` | Execute atomic JDBC ownership transfer |
| Search | `GET` | `/api/search` | Multi-criteria search (`plotId`, `surveyNumber`, `ownerName`, `village`, `taluk`, `district`) |

---

## Key Security Practices

- Prepared statements (`PreparedStatement`) for every SQL query to prevent SQL injection.
- SHA-256 password hashing with constant-time comparison (`MessageDigest.isEqual`) and `transient` password fields so Gson never leaks hashes.
- Database credentials externalized in `db.properties` / environment variables — never hardcoded or exposed to the frontend.
- Ownership transfers run inside `conn.setAutoCommit(false)` with `SELECT ... FOR UPDATE` row locking and automatic `conn.rollback()` on any error.
