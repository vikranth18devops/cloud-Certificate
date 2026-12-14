# REST API Reference

Base URL (local development): `http://127.0.0.1:8000` (proxied through `http://127.0.0.1:5173/api/*`).  
Interactive OpenAPI / Swagger UI: `http://127.0.0.1:8000/docs`

---

## Health & Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service health check (`{"status": "healthy", "service": "cloudsecops360-clm"}`) |
| `GET` | `/api/v1/overview` | Aggregated KPIs, provider/environment/lifecycle distributions, expiry horizon buckets, critical alerts, recent scans, and recent renewals (respects active Mock/Live scope) |

---

## Certificates (Inventory & Validation)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/certificates` | List certificates. Optional query params: `provider`, `environment`, `status`, `risk`, `search`, `expiring_within_days` |
| `GET` | `/api/v1/certificates/{certificate_id}` | Full certificate record including `domains`, `deployments`, `security_findings`, `alerts`, `owner`, `application`, and `config_history` |
| `POST` | `/api/v1/certificates` | Register certificate metadata (`CertificateCreate` JSON; assigned `data_origin="live"`), runs security, expiry, and policy checks |
| `POST` | `/api/v1/certificates/{certificate_id}/validate` | Re-runs cryptographic & security validation on a single certificate and logs an audit entry |

---

## Expiry Management & Alerts

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/alerts` | List expiry and operational alerts. Optional query params: `severity`, `status` |
| `GET` | `/api/v1/alerts/thresholds` | Returns configured escalation matrix (`90d`, `60d`, `30d`, `15d`, `7d`, `3d`, `0d/Expired`) |
| `POST` | `/api/v1/alerts/{alert_id}/acknowledge` | Marks an alert `acknowledged` and appends an audit log record |
| `POST` | `/api/v1/alerts/evaluate` | Re-evaluates expiry thresholds and operational conditions across all certificates |

---

## Security Assessment

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/security/findings` | List open security findings. Optional query params: `severity`, `category` |
| `POST` | `/api/v1/security/assess` | Runs the 13-point security assessment engine across all certificates and updates policy compliance |

---

## Cloud & Infrastructure Discovery

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/discovery/accounts` | List connected Azure, AWS, GCP, On-Prem, and External discovery sources |
| `GET` | `/api/v1/discovery/scans` | List recent discovery and TLS endpoint scan history (up to 30) |
| `POST` | `/api/v1/discovery/sync` | Trigger sync across all accounts or filtered by `cloud_account_id` / `provider` |
| `POST` | `/api/v1/discovery/scan-endpoint` | Perform a live TLS handshake against `{"hostname": "...", "port": 443, "environment": "External"}`, parse the X.509 certificate, and register/update it with `data_origin="live"` |

---

## Applications & Owners

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/applications` | List business applications with component-to-domain topology, dependent endpoint counts, outage impact, and linked certificates |
| `GET` | `/api/v1/owners` | List certificate owner teams and escalation contacts |

---

## Renewal Automation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/renewals` | List renewal workflows ordered by `initiated_at` descending |
| `POST` | `/api/v1/renewals` | Initiate a renewal workflow (`{"certificate_id": 1, "requires_human_approval": true, "notes": "..."}`) |
| `POST` | `/api/v1/renewals/{renewal_id}/approve-execute` | Approve and execute CA renewal, target deployment, and verification (`{"actor": "...", "simulate_failure": false}`) |
| `POST` | `/api/v1/renewals/{renewal_id}/rollback` | Roll back a completed renewal to its `previous_thumbprint` across all deployment targets |

---

## Certificate Authorities, Governance & Audit

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/issuers` | List integrated CAs with active certificate counts, ACME/auto-renewal flags, and annual cost |
| `GET` | `/api/v1/policies` | Evaluate and return all 8 governance policies with live compliance rates and violation counts |
| `PATCH` | `/api/v1/policies/{policy_id}` | Update `enabled`, `severity`, or `rule_config` on a governance policy |
| `GET` | `/api/v1/audit-logs` | List immutable audit records. Optional query params: `action`, `limit` (default `100`, max `300`) |

---

## Platform Settings & Azure Portal Authentication

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/settings` | Return `mock_data_enabled` and current Azure Portal connection metadata |
| `PATCH` | `/api/v1/settings/mock-data` | Enable or disable mock data (`{"enabled": true \| false}`) and re-evaluate policies |
| `GET` | `/api/v1/azure/cli-session` | Detect an active local Azure CLI session (`az account show`) and return tenant/subscription metadata |
| `POST` | `/api/v1/azure/authenticate` | Authenticate using `portal_browser`, `email_password`, `az_cli`, or `service_principal` and sync live Azure Key Vault, App Gateway, and App Service certificates |
| `POST` | `/api/v1/azure/sync` | Re-sync live Azure certificates using the active session |
| `POST` | `/api/v1/azure/disconnect` | Clear ephemeral ARM/Key Vault session tokens and mark Azure Portal disconnected |

---

## Automations Center (8 Core Capabilities)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/automations/rules` | List all 8 automation rules (`AUTO-01` .. `AUTO-08`) with schedules and run status |
| `PATCH` | `/api/v1/automations/rules/{rule_id}` | Enable/disable an automation rule or update its schedule |
| `POST` | `/api/v1/automations/rules/{rule_id}/run` | Execute a single automation capability on demand |
| `POST` | `/api/v1/automations/run-all` | Execute all enabled automation capabilities in lifecycle order |
| `GET` | `/api/v1/automations/runs` | List recent automation execution runs |
| `GET` | `/api/v1/automations/tickets` | List automated renewal tickets (`CLM-TKT-*`) |
| `GET` | `/api/v1/automations/notifications` | List dispatched expiry notifications across Email, Slack, and Teams |
| `GET` | `/api/v1/automations/issuer-validity` | Return issuer trust & validity lifecycle tracker for all active-scope certificates |
