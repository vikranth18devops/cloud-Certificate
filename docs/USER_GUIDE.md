# Operator & Developer User Guide

## 1. Local Setup & Running the Application

### Prerequisites
- Python 3.12+ (tested on Python 3.14) with `backend/.venv`
- Node.js 20+ (tested on v25.6.1) and npm
- Optional: Azure CLI (`az`) for **Azure Portal Browser** or **Detected CLI Session** authentication

### Start the Backend (FastAPI)
```bash
cd backend
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```
The SQLite database (`backend/clm.db`) is created and seeded automatically on first startup.

### Start the Frontend (Vite + React + MUI)
```bash
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```
Open **http://127.0.0.1:5173/** in your browser.

---

## 2. Dashboard Navigation (10 Tabs)

| Section | Tab | Purpose |
| :--- | :--- | :--- |
| **Home** | **Overview** | Executive KPIs, Quick Operations, Health Rings, Cloud Distribution, Expiry Horizon chart, Upcoming Expirations Spotlight table, Cryptographic Hygiene, Application Impact, CA & Policy snapshot, Priority Care Queue, and Recent Automation timeline |
| **Home** | **Certificate Inventory** | Search/filter across cloud-managed and host/external certificates, export CSV, register new certificates, and click any row to open the **Certificate Inspector Drawer** |
| **Home** | **Cloud Discovery** | Connected Azure, AWS, GCP, On-Prem, and External accounts, one-click sync, **Live TLS Endpoint Scanner** (real TLS handshake on any `hostname:port`), and scan history |
| **Home** | **Application Mapping** | Business apps mapped to Frontend, API Gateway, Backend, Load Balancer, and Internal Service certificates with outage blast-radius impact |
| **Security & Alerts** | **Expiry Management** | 7-tier configurable escalation matrix (`90d` down to `Expired`) and interactive alert queue with **Ack** and **Renew** actions |
| **Security & Alerts** | **Security Assessment** | 13-point security check tiles (filterable) and findings table with remediation guidance |
| **Automation & Governance** | **Renewal Automation** | 8-stage pipeline stepper, human approval queue with **Approve & Deploy**, **Test Fail-Safe**, and **Rollback** buttons |
| **Automation & Governance** | **Certificate Authorities** | Integrated CA directory, ACME/auto-renewal support, active certificate counts, and annual licensing spend |
| **Automation & Governance** | **Compliance** | 8 configurable governance policies (`POL-OWN-001` to `POL-LIFE-008`) with live compliance rates and enable/disable switches |
| **Automation & Governance** | **Audit History** | Immutable audit trail filtered by action type |

---

## 3. Top Header Controls

- **Quick Certificate Search**: Search by Common Name or cloud provider from anywhere and jump straight into the **Certificate Inspector Drawer**.
- **Mock: ON / OFF Toggle**:
  - **ON** (default): Shows seeded multi-cloud sample data alongside any live discovered certificates.
  - **OFF**: Shows **only** live authenticated/scanned/registered certificates (`data_origin="live"`).
- **Azure Sign-In**: Opens the **Azure Portal Sign-In (Microsoft Entra ID)** modal with four options:
  1. **Azure Portal Browser** *(Recommended)*: Launches Microsoft's official OAuth browser sign-in window (`login.microsoftonline.com`) supporting email, password, and MFA.
  2. **Email & Password**: Direct sign-in for non-MFA Entra ID accounts.
  3. **Detected CLI Session**: Auto-detects an existing `az login` session on the host and loads subscriptions, Key Vaults, Application Gateways, and App Service certificates in one click.
  4. **Service Principal**: Connects using `Tenant ID`, `Client ID`, and `Client Secret` (kept ephemeral in memory, never saved to the database).
- **Alerts Bell**: Opens a quick popover of open Critical/High alerts.
- **Light / Dark Theme Switch**: Toggles between Light and Dark modes (persisted in `localStorage`).

---

## 4. Running Tests & Production Build

### Backend Integration Tests
```bash
cd backend
.venv/bin/python -m pytest -v
```
Tests in `backend/tests/test_clm_api.py` use an isolated temporary SQLite database and cover health/overview, inventory/detail, registration/validation, renewal approval & rollback, operational endpoints, and mock-data toggle / Azure auth validation.

### Frontend TypeScript & Vite Production Build
```bash
cd frontend
npm run build
```
