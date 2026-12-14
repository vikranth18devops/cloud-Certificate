from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field


class OwnerOut(BaseModel):
    id: int
    team_name: str
    business_owner: str
    technical_owner: str
    owner_email: str
    slack_channel: Optional[str] = None
    teams_channel: Optional[str] = None
    escalation_contact: Optional[str] = None

    model_config = {"from_attributes": True}


class ApplicationBrief(BaseModel):
    id: int
    name: str
    code: str
    environment: str
    criticality: str
    business_unit: str
    dependent_endpoints_count: int
    outage_impact: str

    model_config = {"from_attributes": True}


class DeploymentOut(BaseModel):
    id: int
    certificate_id: int
    application_id: Optional[int] = None
    cloud_provider: str
    service_type: str
    resource_name: str
    resource_id: str
    component_role: str
    environment: str
    region: str
    endpoint_url: Optional[str] = None
    port: int
    deployment_status: str
    served_thumbprint: Optional[str] = None
    last_verified_at: datetime

    model_config = {"from_attributes": True}


class DomainOut(BaseModel):
    id: int
    domain_name: str
    is_primary: bool
    is_wildcard: bool
    validation_status: str
    last_checked_at: datetime

    model_config = {"from_attributes": True}


class SecurityFindingOut(BaseModel):
    id: int
    certificate_id: int
    certificate_name: Optional[str] = None
    common_name: Optional[str] = None
    cloud_provider: Optional[str] = None
    check_category: str
    severity: str
    title: str
    description: str
    remediation: str
    status: str
    detected_at: datetime

    model_config = {"from_attributes": True}


class AlertOut(BaseModel):
    id: int
    certificate_id: int
    certificate_name: Optional[str] = None
    common_name: Optional[str] = None
    cloud_provider: Optional[str] = None
    days_remaining: Optional[int] = None
    alert_type: str
    threshold_days: Optional[int] = None
    severity: str
    title: str
    message: str
    recommended_action: str
    status: str
    channels_notified: list[str]
    triggered_at: datetime
    resolved_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class CertificateOut(BaseModel):
    id: int
    cert_uid: str
    name: str
    thumbprint: str
    serial_number: str
    common_name: str
    sans: list[str]
    is_wildcard: bool
    issuer_id: Optional[int] = None
    ca_name: str
    issuer_organization: str
    valid_from: datetime
    valid_until: datetime
    days_remaining: int
    key_algorithm: str
    key_size: int
    signature_algorithm: str
    cert_type: str
    cloud_provider: str
    tenant: Optional[str] = None
    subscription_or_account: Optional[str] = None
    region: str
    is_cloud_managed: bool
    is_shadow: bool
    environment: str
    lifecycle_status: str
    auto_renewal_enabled: bool
    renewal_date: Optional[datetime] = None
    renewal_status: str
    security_score: int
    risk_level: str
    weak_algorithm: bool
    invalid_chain: bool
    hostname_mismatch: bool
    revocation_status: str
    ct_logged: bool
    ct_log_reference: Optional[str] = None
    private_key_storage_ref: str
    private_key_protected: bool
    discovery_source: str
    last_scanned_at: datetime
    next_scan_at: datetime
    last_validated_at: datetime
    last_discovered_at: datetime
    cert_created_at: datetime
    cert_modified_at: datetime
    config_history: list[dict[str, Any]]
    owner: Optional[OwnerOut] = None
    application: Optional[ApplicationBrief] = None
    deployments_count: int = 0
    findings_count: int = 0

    model_config = {"from_attributes": True}


class CertificateDetailOut(CertificateOut):
    domains: list[DomainOut] = []
    deployments: list[DeploymentOut] = []
    security_findings: list[SecurityFindingOut] = []
    alerts: list[AlertOut] = []


class CertificateCreate(BaseModel):
    name: str
    common_name: str
    sans: list[str] = []
    ca_name: str = "DigiCert Global G2"
    issuer_organization: str = "DigiCert Inc"
    key_algorithm: str = "RSA"
    key_size: int = 2048
    signature_algorithm: str = "SHA256withRSA"
    cert_type: str = "OV"
    cloud_provider: str = "Azure"
    region: str = "eastus"
    environment: str = "Prod"
    days_valid: int = 365
    is_cloud_managed: bool = True
    auto_renewal_enabled: bool = True
    discovery_source: str = "Manual / API Registration"
    private_key_storage_ref: str = "azure-kv://prod-core-kv/keys/registered-key"
    owner_id: Optional[int] = None
    application_id: Optional[int] = None


class CloudAccountOut(BaseModel):
    id: int
    provider: str
    account_name: str
    account_identifier: str
    tenant_or_org: Optional[str] = None
    region: str
    services_enabled: list[str]
    discovery_method: str
    connection_status: str
    certificates_found: int
    last_synced_at: datetime

    model_config = {"from_attributes": True}


class IssuerOut(BaseModel):
    id: int
    name: str
    organization: str
    ca_type: str
    is_approved: bool
    acme_supported: bool
    auto_renewal_supported: bool
    api_integration: str
    annual_cost_usd: float
    cost_per_cert_usd: float
    active_cert_count: int
    status: str

    model_config = {"from_attributes": True}


class ApplicationOut(ApplicationBrief):
    owner: Optional[OwnerOut] = None
    components_json: list[dict[str, Any]] = []
    certificates_count: int = 0
    expiring_soon_count: int = 0
    highest_risk: str = "Low"
    mapped_certificates: list[dict[str, Any]] = []

    model_config = {"from_attributes": True}


class RenewalOut(BaseModel):
    id: int
    certificate_id: int
    certificate_name: Optional[str] = None
    common_name: Optional[str] = None
    cloud_provider: Optional[str] = None
    environment: Optional[str] = None
    workflow_uid: str
    stage: str
    requested_by: str
    approved_by: Optional[str] = None
    ca_provider: str
    requires_human_approval: bool
    total_targets: int
    verified_targets: int
    previous_thumbprint: str
    new_thumbprint: Optional[str] = None
    rollback_available: bool
    failure_reason: Optional[str] = None
    notes: Optional[str] = None
    initiated_at: datetime
    approved_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class RenewalInitiateRequest(BaseModel):
    certificate_id: int
    requested_by: str = "sre-platform@cloudsecops360.io"
    requires_human_approval: bool = True
    notes: Optional[str] = None


class RenewalActionRequest(BaseModel):
    actor: str = "secops-lead@cloudsecops360.io"
    notes: Optional[str] = None
    simulate_failure: bool = False


class PolicyOut(BaseModel):
    id: int
    policy_code: str
    name: str
    category: str
    description: str
    severity: str
    enabled: bool
    rule_config: dict[str, Any]
    compliance_rate: float
    violation_count: int

    model_config = {"from_attributes": True}


class PolicyUpdateRequest(BaseModel):
    enabled: Optional[bool] = None
    severity: Optional[str] = None
    rule_config: Optional[dict[str, Any]] = None


class AuditLogOut(BaseModel):
    id: int
    certificate_id: Optional[int] = None
    certificate_name: Optional[str] = None
    actor: str
    action: str
    resource_affected: str
    validation_succeeded: bool
    previous_state: Optional[dict[str, Any]] = None
    new_state: Optional[dict[str, Any]] = None
    details: str
    event_timestamp: datetime

    model_config = {"from_attributes": True}


class ScanHistoryOut(BaseModel):
    id: int
    cloud_account_id: Optional[int] = None
    account_name: Optional[str] = None
    scan_type: str
    target: str
    status: str
    certs_discovered: int
    new_certs: int
    findings_detected: int
    duration_ms: int
    started_at: datetime
    completed_at: datetime
    summary: str

    model_config = {"from_attributes": True}


class EndpointScanRequest(BaseModel):
    hostname: str = Field(..., min_length=3, max_length=255)
    port: int = Field(default=443, ge=1, le=65535)
    environment: str = "External"
    owner_id: Optional[int] = None


class DiscoveryTriggerRequest(BaseModel):
    cloud_account_id: Optional[int] = None
    provider: Optional[str] = None
    actor: str = "discovery-scheduler"


class OverviewResponse(BaseModel):
    total_certificates: int
    active_certificates: int
    expiring_in_30_days: int
    expiring_in_7_days: int
    expired_certificates: int
    revoked_certificates: int
    renewal_success_rate: float
    average_security_score: float
    compliance_score: float
    shadow_certificates: int
    orphan_certificates: int
    provider_distribution: list[dict[str, Any]]
    environment_distribution: list[dict[str, Any]]
    lifecycle_distribution: list[dict[str, Any]]
    expiry_buckets: list[dict[str, Any]]
    critical_alerts: list[AlertOut]
    recent_scans: list[ScanHistoryOut]
    recent_renewals: list[RenewalOut]


class PlatformSettingsOut(BaseModel):
    mock_data_enabled: bool
    azure_auth_enabled: bool
    azure_auth_method: Optional[str] = None
    azure_tenant_id: Optional[str] = None
    azure_client_id: Optional[str] = None
    azure_principal_name: Optional[str] = None
    azure_subscriptions: list[str] = []
    azure_last_synced_at: Optional[datetime] = None
    azure_last_error: Optional[str] = None

    model_config = {"from_attributes": True}


class MockToggleRequest(BaseModel):
    enabled: bool


class AzureAuthRequest(BaseModel):
    auth_method: str = Field(..., pattern="^(portal_browser|email_password|az_cli|service_principal)$")
    email: Optional[str] = None
    password: Optional[str] = None
    tenant_id: Optional[str] = None
    client_id: Optional[str] = None
    client_secret: Optional[str] = None
    subscription_id: Optional[str] = None
    disable_mock_data: bool = True


class AutomationRuleOut(BaseModel):
    id: int
    rule_code: str
    name: str
    capability: str
    description: str
    enabled: bool
    schedule_cron: str
    last_run_at: Optional[datetime] = None
    last_status: str
    last_summary: Optional[str] = None
    total_runs: int

    model_config = {"from_attributes": True}


class AutomationRuleUpdate(BaseModel):
    enabled: Optional[bool] = None
    schedule_cron: Optional[str] = None


class AutomationRunOut(BaseModel):
    id: int
    rule_id: Optional[int] = None
    run_uid: str
    capability: str
    trigger_type: str
    status: str
    items_processed: int
    actions_taken: int
    duration_ms: int
    summary: str
    started_at: datetime
    completed_at: datetime

    model_config = {"from_attributes": True}


class RenewalTicketOut(BaseModel):
    id: int
    ticket_key: str
    certificate_id: int
    certificate_name: Optional[str] = None
    common_name: Optional[str] = None
    cloud_provider: Optional[str] = None
    days_remaining: Optional[int] = None
    renewal_id: Optional[int] = None
    title: str
    priority: str
    status: str
    assigned_team: str
    external_itsm_system: str
    due_date: datetime
    created_by: str
    notes: Optional[str] = None
    created_at: datetime
    closed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class NotificationDispatchOut(BaseModel):
    id: int
    certificate_id: int
    common_name: Optional[str] = None
    alert_id: Optional[int] = None
    channel: str
    recipient: str
    severity: str
    subject: str
    body_preview: str
    delivery_status: str
    dispatched_at: datetime

    model_config = {"from_attributes": True}


class IssuerValidityRecordOut(BaseModel):
    certificate_id: int
    cert_uid: str
    common_name: str
    cloud_provider: str
    ca_name: str
    issuer_organization: str
    ca_approved: bool
    valid_from: datetime
    valid_until: datetime
    total_lifetime_days: int
    days_remaining: int
    auto_renewal_enabled: bool
    lifecycle_status: str
    validity_health: str
