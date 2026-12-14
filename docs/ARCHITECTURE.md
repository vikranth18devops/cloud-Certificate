# Architecture — CloudSecOps 360 Centralized Certificate Lifecycle Management (CLM)

## 1. High-Level System Design

CloudSecOps 360 CLM discovers, validates, monitors, assesses, renews, and audits SSL/TLS certificates across multi-cloud environments (Azure, AWS, GCP), on-premises servers (Nginx, Apache, Linux/Windows VMs, Kubernetes Secrets/Ingress), and external public endpoints from one centralized control plane.

```mermaid
flowchart TB
    UI["React 19 + TypeScript + Material UI Dashboard<br/>(10 Tabs + Inspector Drawer + Azure Sign-In)"]
    Proxy["Vite Dev Proxy (/api/* -> 127.0.0.1:8000)"]
    API["FastAPI Backend (/api/v1/*)"]

    subgraph Engines["Core CLM Intelligence Engines"]
        Disc["Discovery Engine<br/>(Cloud APIs + Live TLS Scanner)"]
        Az["Azure Connector<br/>(Entra ID + ARM + Key Vault)"]
        Sec["Security Assessment Engine<br/>(13 Cryptographic & Posture Checks)"]
        Exp["Expiry Monitor<br/>(7-Tier Alert Matrix + Operational Rules)"]
        Ren["Renewal Engine<br/>(Approval Gate + Verify + Rollback)"]
        Pol["Policy Engine<br/>(8 Governance Rules)"]
        Scope["Data Scope Filter<br/>(Mock vs. Live Isolation)"]
    end

    DB[("SQLAlchemy ORM<br/>SQLite (clm.db) / PostgreSQL-ready<br/>13 Entities + PlatformSettings")]

    UI --> Proxy --> API
    API --> Engines
    Engines --> DB
```

### Zero-Key Storage Architecture
Private keys are **never** stored, cached, or returned by the backend or rendered in the frontend UI. The `certificates` table stores only a `private_key_storage_ref` pointer (for example `azure-kv://...`, `aws-acm://...`, `gcp-cm://...`, or `hsm-pkcs11://...`) alongside `private_key_protected`.

### Mock vs. Live Data Isolation
Every domain table inherits `AuditMetadataMixin` in `backend/app/models.py`, which provides:
- `collection_timestamp`
- `event_timestamp`
- `source_provider`
- `historical_status`
- `data_origin` (`"mock"` for seeded sample data, `"live"` for Azure Portal discovery, live TLS endpoint scans, and user-registered records)

The singleton `PlatformSettings` row controls `mock_data_enabled`. When disabled, `apply_origin_filter()` in `backend/app/engines/data_scope.py` filters all inventory, KPI, alert, finding, renewal, application, issuer, scan, and audit queries strictly to `data_origin == "live"`.

---

## 2. Backend Module Layout

| File | Responsibility |
| :--- | :--- |
| `backend/app/main.py` | FastAPI app initialization, CORS middleware, SQLite schema upgrade check (`_ensure_data_origin_columns`), and startup seeding |
| `backend/app/config.py` | Pydantic `Settings` (`CLM_DATABASE_URL`, `CLM_CORS_ORIGINS`, `CLM_API_PREFIX`) |
| `backend/app/database.py` | SQLAlchemy engine, `SessionLocal`, `Base`, and `get_db` dependency |
| `backend/app/models.py` | All 13 CLM entities + `PlatformSettings` |
| `backend/app/schemas.py` | Pydantic request/response contracts |
| `backend/app/seed.py` | Multi-cloud + VM/K8s/External initial dataset (`data_origin="mock"`) |
| `backend/app/engines/azure_connector.py` | Entra ID auth (`portal_browser`, `email_password`, `az_cli`, `service_principal`) + ARM & Key Vault discovery |
| `backend/app/engines/discovery.py` | Live X.509 TLS handshake scanner (`ssl` + `cryptography.x509`) + cloud/infra discovery sync |
| `backend/app/engines/security_assessment.py` | 13-point certificate security assessment & scoring |
| `backend/app/engines/expiry_monitor.py` | Configurable expiry threshold & operational alert engine |
| `backend/app/engines/renewal_engine.py` | Human-approved renewal pipeline, fail-safe simulation, target verification, and rollback |
| `backend/app/engines/policy_engine.py` | 8 governance policies (`POL-OWN-001` through `POL-LIFE-008`) |
| `backend/app/engines/data_scope.py` | Shared `PlatformSettings` lookup & `mock`/`live` query filter |

---

## 3. Database Schema (13 Core Entities + Settings)

1. `cloud_accounts` — Connected Azure, AWS, GCP, On-Prem, and External discovery sources.
2. `certificate_issuers` — Integrated public, cloud-managed, private, and legacy CAs with ACME/auto-renewal capabilities and annual cost tracking.
3. `certificate_owners` — Business owners, technical owners, and Slack/Teams/Email escalation contacts.
4. `certificate_applications` — Business apps, environment (`Prod`/`UAT`/`QA`/`Dev`), tier criticality, component mappings, and outage impact descriptions.
5. `certificates` — Master certificate inventory (IDs, thumbprint, serial, CN, SANs, CA, validity, algorithm/key size, location, lifecycle, renewal status, security score, CT log reference, vault key reference, timestamps, and config history).
6. `certificate_domains` — Individual primary/SAN domain validation records per certificate.
7. `certificate_deployments` — Bound infrastructure targets (Key Vault, App Gateway, Front Door, AKS, App Services, ACM, ALB/NLB, CloudFront, API Gateway, EKS, GCP Cert Manager/LB/GKE, Nginx, IIS, Public TLS Endpoints) and served thumbprint verification status.
8. `certificate_renewals` — Approval-gated renewal workflow tracking (`pending_approval`, `approved`, `completed`, `failed`, `rolled_back`), target counts, previous/new thumbprints, and rollback availability.
9. `certificate_alerts` — Active, acknowledged, and resolved expiry & operational alerts with channel notification records (`Email`, `Teams`, `Slack`).
10. `certificate_security_findings` — Open/resolved findings across the 13 security check categories with remediation instructions.
11. `certificate_policies` — Configurable governance policy rules, enabled state, severity, compliance rate, and violation counts.
12. `certificate_audit_logs` — Immutable change history capturing actor, action, resource affected, validation outcome, and before/after state JSON.
13. `certificate_scan_history` — Audit log of cloud API syncs and live TLS endpoint scans with duration and discovery counts.
14. `platform_settings` — Runtime `mock_data_enabled` flag and active Azure Portal authentication metadata (never storing secrets or tokens).

---

## 4. Security & Renewal Lifecycle Guarantees

### 13 Security Checks (`security_assessment.py`)
1. Weak key size (RSA `< 2048` or ECDSA `< 256`)
2. Deprecated signature algorithm (`SHA1`, `MD5`)
3. Self-signed certificate detection
4. Expired certificate detection
5. Domain / hostname mismatch
6. Missing SAN extension
7. Invalid intermediate trust chain
8. CA revocation status (`OCSP/CRL`)
9. Wildcard certificate exposure
10. Duplicate active certificates sharing a Common Name
11. Unprotected private key storage (non-HSM / host filesystem)
12. Unused certificates (0 discovered deployments)
13. Orphan certificates (no assigned technical owner)

### 8-Stage Renewal Workflow (`renewal_engine.py`)
1. Expiry detected / request initiated (`pending_approval`)
2. Target deployments & owner identified
3. Renewal request queued
4. Human approval (`POST /api/v1/renewals/{id}/approve-execute`)
5. CA renewal (or fail-safe halt on `simulate_failure=true` preserving the working cert)
6. Multi-target deployment update
7. Endpoint TLS thumbprint verification & open alert resolution
8. Audit logging + policy re-evaluation (with `POST /api/v1/renewals/{id}/rollback` support)

---

## 5. Frontend Architecture

- **Entry & Shell**: `frontend/src/main.tsx` loads `animations.css` and `App.tsx`.
- **Theme System**: `frontend/src/theme.ts` provides `createAppTheme("light" | "dark")` using a TailwindAdmin React palette (`#5d87ff` primary, `#49beff` sky secondary, `#13deb9` mint success, `#ffae1f` amber warning, `#fa896b` coral error, `#f8fafc` Slate-50 light canvas) with Light/Dark persistence in `localStorage`.
- **Navigation & Inspector**: `SidebarNav.tsx` provides a collapsible left sidebar (`264px` / `76px` mini-rail) with live badge counts; `CertificateDetailDrawer.tsx` shows full metadata, SANs, deployments, findings, and one-click validate/renew actions; `AzureAuthDialog.tsx` handles Entra ID authentication and active session auto-detection.
