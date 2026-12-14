export interface Owner {
  id: number;
  team_name: string;
  business_owner: string;
  technical_owner: string;
  owner_email: string;
  slack_channel?: string | null;
  teams_channel?: string | null;
  escalation_contact?: string | null;
}

export interface ApplicationBrief {
  id: number;
  name: string;
  code: string;
  environment: string;
  criticality: string;
  business_unit: string;
  dependent_endpoints_count: number;
  outage_impact: string;
}

export interface Deployment {
  id: number;
  certificate_id: number;
  application_id?: number | null;
  cloud_provider: string;
  service_type: string;
  resource_name: string;
  resource_id: string;
  component_role: string;
  environment: string;
  region: string;
  endpoint_url?: string | null;
  port: number;
  deployment_status: string;
  served_thumbprint?: string | null;
  last_verified_at: string;
}

export interface DomainRecord {
  id: number;
  domain_name: string;
  is_primary: boolean;
  is_wildcard: boolean;
  validation_status: string;
  last_checked_at: string;
}

export interface SecurityFinding {
  id: number;
  certificate_id: number;
  certificate_name?: string | null;
  common_name?: string | null;
  cloud_provider?: string | null;
  check_category: string;
  severity: string;
  title: string;
  description: string;
  remediation: string;
  status: string;
  detected_at: string;
}

export interface AlertItem {
  id: number;
  certificate_id: number;
  certificate_name?: string | null;
  common_name?: string | null;
  cloud_provider?: string | null;
  days_remaining?: number | null;
  alert_type: string;
  threshold_days?: number | null;
  severity: string;
  title: string;
  message: string;
  recommended_action: string;
  status: string;
  channels_notified: string[];
  triggered_at: string;
  resolved_at?: string | null;
}

export interface Certificate {
  id: number;
  cert_uid: string;
  name: string;
  thumbprint: string;
  serial_number: string;
  common_name: string;
  sans: string[];
  is_wildcard: boolean;
  issuer_id?: number | null;
  ca_name: string;
  issuer_organization: string;
  valid_from: string;
  valid_until: string;
  days_remaining: number;
  key_algorithm: string;
  key_size: number;
  signature_algorithm: string;
  cert_type: string;
  cloud_provider: string;
  tenant?: string | null;
  subscription_or_account?: string | null;
  region: string;
  is_cloud_managed: boolean;
  is_shadow: boolean;
  environment: string;
  lifecycle_status: string;
  auto_renewal_enabled: boolean;
  renewal_date?: string | null;
  renewal_status: string;
  security_score: number;
  risk_level: string;
  weak_algorithm: boolean;
  invalid_chain: boolean;
  hostname_mismatch: boolean;
  revocation_status: string;
  ct_logged: boolean;
  ct_log_reference?: string | null;
  private_key_storage_ref: string;
  private_key_protected: boolean;
  discovery_source: string;
  last_scanned_at: string;
  next_scan_at: string;
  last_validated_at: string;
  last_discovered_at: string;
  cert_created_at: string;
  cert_modified_at: string;
  config_history: Array<Record<string, unknown>>;
  owner?: Owner | null;
  application?: ApplicationBrief | null;
  deployments_count: number;
  findings_count: number;
}

export interface CertificateDetail extends Certificate {
  domains: DomainRecord[];
  deployments: Deployment[];
  security_findings: SecurityFinding[];
  alerts: AlertItem[];
}

export interface CloudAccount {
  id: number;
  provider: string;
  account_name: string;
  account_identifier: string;
  tenant_or_org?: string | null;
  region: string;
  services_enabled: string[];
  discovery_method: string;
  connection_status: string;
  certificates_found: number;
  last_synced_at: string;
}

export interface Issuer {
  id: number;
  name: string;
  organization: string;
  ca_type: string;
  is_approved: boolean;
  acme_supported: boolean;
  auto_renewal_supported: boolean;
  api_integration: string;
  annual_cost_usd: number;
  cost_per_cert_usd: number;
  active_cert_count: number;
  status: string;
}

export interface ApplicationMapping extends ApplicationBrief {
  owner?: Owner | null;
  components_json: Array<{ component: string; domain: string; hosting: string }>;
  certificates_count: number;
  expiring_soon_count: number;
  highest_risk: string;
  mapped_certificates: Array<{
    id: number;
    cert_uid: string;
    name: string;
    common_name: string;
    cloud_provider: string;
    days_remaining: number;
    lifecycle_status: string;
    risk_level: string;
  }>;
}

export interface RenewalWorkflow {
  id: number;
  certificate_id: number;
  certificate_name?: string | null;
  common_name?: string | null;
  cloud_provider?: string | null;
  environment?: string | null;
  workflow_uid: string;
  stage: string;
  requested_by: string;
  approved_by?: string | null;
  ca_provider: string;
  requires_human_approval: boolean;
  total_targets: number;
  verified_targets: number;
  previous_thumbprint: string;
  new_thumbprint?: string | null;
  rollback_available: boolean;
  failure_reason?: string | null;
  notes?: string | null;
  initiated_at: string;
  approved_at?: string | null;
  completed_at?: string | null;
}

export interface GovernancePolicy {
  id: number;
  policy_code: string;
  name: string;
  category: string;
  description: string;
  severity: string;
  enabled: boolean;
  rule_config: Record<string, unknown>;
  compliance_rate: number;
  violation_count: number;
}

export interface AuditLog {
  id: number;
  certificate_id?: number | null;
  certificate_name?: string | null;
  actor: string;
  action: string;
  resource_affected: string;
  validation_succeeded: boolean;
  previous_state?: Record<string, unknown> | null;
  new_state?: Record<string, unknown> | null;
  details: string;
  event_timestamp: string;
}

export interface ScanHistory {
  id: number;
  cloud_account_id?: number | null;
  account_name?: string | null;
  scan_type: string;
  target: string;
  status: string;
  certs_discovered: number;
  new_certs: number;
  findings_detected: number;
  duration_ms: number;
  started_at: string;
  completed_at: string;
  summary: string;
}

export interface ExpiryThreshold {
  days: number;
  severity: string;
  action: string;
  channels: string[];
}

export interface OverviewResponse {
  total_certificates: number;
  active_certificates: number;
  expiring_in_30_days: number;
  expiring_in_7_days: number;
  expired_certificates: number;
  revoked_certificates: number;
  renewal_success_rate: number;
  average_security_score: number;
  compliance_score: number;
  shadow_certificates: number;
  orphan_certificates: number;
  provider_distribution: Array<{ provider: string; count: number }>;
  environment_distribution: Array<{ environment: string; count: number }>;
  lifecycle_distribution: Array<{ status: string; count: number }>;
  expiry_buckets: Array<{ bucket: string; count: number }>;
  critical_alerts: AlertItem[];
  recent_scans: ScanHistory[];
  recent_renewals: RenewalWorkflow[];
}

export interface PlatformSettings {
  mock_data_enabled: boolean;
  azure_auth_enabled: boolean;
  azure_auth_method?: string | null;
  azure_tenant_id?: string | null;
  azure_client_id?: string | null;
  azure_principal_name?: string | null;
  azure_subscriptions: string[];
  azure_last_synced_at?: string | null;
  azure_last_error?: string | null;
}

export interface AutomationRule {
  id: number;
  rule_code: string;
  name: string;
  capability: string;
  description: string;
  enabled: boolean;
  schedule_cron: string;
  last_run_at?: string | null;
  last_status: string;
  last_summary?: string | null;
  total_runs: number;
}

export interface AutomationRun {
  id: number;
  rule_id?: number | null;
  run_uid: string;
  capability: string;
  trigger_type: string;
  status: string;
  items_processed: number;
  actions_taken: number;
  duration_ms: number;
  summary: string;
  started_at: string;
  completed_at: string;
}

export interface RenewalTicket {
  id: number;
  ticket_key: string;
  certificate_id: number;
  certificate_name?: string | null;
  common_name?: string | null;
  cloud_provider?: string | null;
  days_remaining?: number | null;
  renewal_id?: number | null;
  title: string;
  priority: string;
  status: string;
  assigned_team: string;
  external_itsm_system: string;
  due_date: string;
  created_by: string;
  notes?: string | null;
  created_at: string;
  closed_at?: string | null;
}

export interface NotificationDispatch {
  id: number;
  certificate_id: number;
  common_name?: string | null;
  alert_id?: number | null;
  channel: string;
  recipient: string;
  severity: string;
  subject: string;
  body_preview: string;
  delivery_status: string;
  dispatched_at: string;
}

export interface IssuerValidityRecord {
  certificate_id: number;
  cert_uid: string;
  common_name: string;
  cloud_provider: string;
  ca_name: string;
  issuer_organization: string;
  ca_approved: boolean;
  valid_from: string;
  valid_until: string;
  total_lifetime_days: number;
  days_remaining: number;
  auto_renewal_enabled: boolean;
  lifecycle_status: string;
  validity_health: string;
}
