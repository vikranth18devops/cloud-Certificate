# CloudSecOps 360 — Centralized Certificate Lifecycle Management (CLM)

A full-stack multi-cloud and infrastructure-wide SSL/TLS Certificate Lifecycle Management module built with **Python + FastAPI + SQLAlchemy** and **React 19 + TypeScript + Material UI** (styled after TailwindAdmin React with Light/Dark modes and motion micro-interactions).

## Documentation
- [Architecture & Data Model](docs/ARCHITECTURE.md) — System design, Zero-Key Storage architecture, 13 database entities, and 7 core CLM engines.
- [REST API Reference](docs/API_REFERENCE.md) — Complete `/api/v1/*` endpoint reference.
- [Operator & Developer User Guide](docs/USER_GUIDE.md) — Setup instructions, 10-tab walkthrough, Azure Portal sign-in, Mock/Live toggle, and test commands.

## Key Capabilities
- **Infrastructure-Wide Discovery**: Azure (Key Vault, App Gateway, Front Door, AKS, App Services), AWS (ACM, ALB, NLB, CloudFront, API Gateway, EKS), GCP (Certificate Manager, Cloud LB, GKE), On-Premises (Nginx, Apache, Linux/Windows VMs, Kubernetes), and a **Live TLS Endpoint Scanner** (`ssl` + `cryptography.x509`).
- **Live Azure Portal Authentication**: Sign in via **Azure Portal Browser SSO** (email, password & MFA), **Email & Password**, **Detected Azure CLI Session**, or **Entra ID Service Principal** to load live Azure subscriptions and certificates.
- **Mock / Live Data Mode Toggle**: Switch seamlessly between seeded multi-cloud sample inventory and strictly live discovered/registered data.
- **13-Point Security Assessment & 8 Governance Policies**: Automated cryptographic scoring, expiry threshold alerting (`90d` to `Expired`), approval-gated zero-downtime renewal with rollback, and immutable audit logging.
- **Zero-Key Storage Architecture**: Private keys never leave cloud vaults/HSMs; only storage references are persisted.

## Quick Start

### Backend (FastAPI)
```bash
cd backend
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```
API docs: http://127.0.0.1:8000/docs

### Frontend (React + TypeScript + MUI)
```bash
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```
Dashboard UI: http://127.0.0.1:5173/

### Verification Commands
```bash
cd backend && .venv/bin/python -m pytest -v
cd frontend && npm run build
```
