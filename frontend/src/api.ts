import {
  AlertItem,
  ApplicationMapping,
  AuditLog,
  AutomationRule,
  AutomationRun,
  Certificate,
  CertificateDetail,
  CloudAccount,
  ExpiryThreshold,
  GovernancePolicy,
  Issuer,
  IssuerValidityRecord,
  NotificationDispatch,
  OverviewResponse,
  Owner,
  PlatformSettings,
  RenewalTicket,
  RenewalWorkflow,
  ScanHistory,
  SecurityFinding,
} from "./types";

const BASE = "/api/v1";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let detail = "";
    try {
      detail = JSON.parse(text).detail || "";
    } catch {
      detail = text && text.length < 180 ? text : "";
    }
    throw new Error(
      detail ||
        (res.status === 500
          ? "Backend server unreachable or encountered an internal error (500). Please ensure FastAPI is running on port 8000."
          : `API Error ${res.status}`)
    );
  }
  return res.json();
}

export const clmApi = {
  getOverview: () => req<OverviewResponse>("/overview"),
  getCertificates: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : "";
    return req<Certificate[]>(`/certificates${qs ? `?${qs}` : ""}`);
  },
  getCertificateDetail: (id: number) => req<CertificateDetail>(`/certificates/${id}`),
  registerCertificate: (payload: Record<string, unknown>) =>
    req<Certificate>("/certificates", { method: "POST", body: JSON.stringify(payload) }),
  validateCertificate: (id: number) =>
    req<{ status: string; security_score: number; findings_count: number }>(
      `/certificates/${id}/validate`,
      { method: "POST" }
    ),

  getAlerts: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : "";
    return req<AlertItem[]>(`/alerts${qs ? `?${qs}` : ""}`);
  },
  getExpiryThresholds: () => req<ExpiryThreshold[]>("/alerts/thresholds"),
  acknowledgeAlert: (id: number) =>
    req<{ status: string }>(`/alerts/${id}/acknowledge`, { method: "POST" }),
  evaluateAlerts: () => req<Record<string, number>>("/alerts/evaluate", { method: "POST" }),

  getSecurityFindings: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : "";
    return req<SecurityFinding[]>(`/security/findings${qs ? `?${qs}` : ""}`);
  },
  runSecurityAssess: () => req<Record<string, number>>("/security/assess", { method: "POST" }),

  getCloudAccounts: () => req<CloudAccount[]>("/discovery/accounts"),
  getScanHistory: () => req<ScanHistory[]>("/discovery/scans"),
  syncDiscovery: (payload: { cloud_account_id?: number; provider?: string }) =>
    req<{ synced_sources: number }>("/discovery/sync", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  scanEndpoint: (payload: { hostname: string; port: number; environment: string }) =>
    req<Record<string, unknown>>("/discovery/scan-endpoint", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getApplications: () => req<ApplicationMapping[]>("/applications"),
  getOwners: () => req<Owner[]>("/owners"),

  getRenewals: () => req<RenewalWorkflow[]>("/renewals"),
  initiateRenewal: (payload: {
    certificate_id: number;
    requires_human_approval: boolean;
    notes?: string;
  }) => req<RenewalWorkflow>("/renewals", { method: "POST", body: JSON.stringify(payload) }),
  approveExecuteRenewal: (id: number, simulateFailure = false) =>
    req<RenewalWorkflow>(`/renewals/${id}/approve-execute`, {
      method: "POST",
      body: JSON.stringify({
        actor: "secops-lead@cloudsecops360.io",
        simulate_failure: simulateFailure,
      }),
    }),
  rollbackRenewal: (id: number) =>
    req<RenewalWorkflow>(`/renewals/${id}/rollback`, {
      method: "POST",
      body: JSON.stringify({ actor: "secops-lead@cloudsecops360.io" }),
    }),

  getIssuers: () => req<Issuer[]>("/issuers"),
  getPolicies: () => req<GovernancePolicy[]>("/policies"),
  updatePolicy: (id: number, payload: { enabled?: boolean; severity?: string }) =>
    req<GovernancePolicy>(`/policies/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  getAuditLogs: (action?: string) => {
    const qs = action && action !== "All" ? `?action=${encodeURIComponent(action)}` : "";
    return req<AuditLog[]>(`/audit-logs${qs}`);
  },

  getSettings: () => req<PlatformSettings>("/settings"),
  checkAzureCliSession: () =>
    req<{
      available: boolean;
      principal?: string;
      tenant_id?: string;
      subscription_id?: string;
      subscription_name?: string;
    }>("/azure/cli-session"),
  toggleMockData: (enabled: boolean) =>
    req<PlatformSettings>("/settings/mock-data", {
      method: "PATCH",
      body: JSON.stringify({ enabled }),
    }),
  authenticateAzure: (payload: {
    auth_method: "portal_browser" | "email_password" | "az_cli" | "service_principal";
    email?: string;
    password?: string;
    tenant_id?: string;
    client_id?: string;
    client_secret?: string;
    subscription_id?: string;
    disable_mock_data: boolean;
  }) =>
    req<{
      authenticated: boolean;
      principal: string;
      subscriptions: string[];
      certs_discovered: number;
      new_certs: number;
    }>("/azure/authenticate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  syncAzureNow: () =>
    req<{ subscriptions: string[]; certs_discovered: number; new_certs: number }>(
      "/azure/sync",
      { method: "POST" }
    ),
  disconnectAzure: () =>
    req<PlatformSettings>("/azure/disconnect", { method: "POST" }),

  getAutomationRules: () => req<AutomationRule[]>("/automations/rules"),
  updateAutomationRule: (id: number, payload: { enabled?: boolean; schedule_cron?: string }) =>
    req<AutomationRule>(`/automations/rules/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  runAutomationRule: (id: number) =>
    req<AutomationRun>(`/automations/rules/${id}/run`, { method: "POST" }),
  runAllAutomations: () =>
    req<AutomationRun[]>("/automations/run-all", { method: "POST" }),
  getAutomationRuns: () => req<AutomationRun[]>("/automations/runs"),
  getRenewalTickets: () => req<RenewalTicket[]>("/automations/tickets"),
  getNotifications: () => req<NotificationDispatch[]>("/automations/notifications"),
  getIssuerValidity: () => req<IssuerValidityRecord[]>("/automations/issuer-validity"),
};
