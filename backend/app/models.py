from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class AuditMetadataMixin:
    """Common tracking fields required across every CLM database entity."""

    collection_timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    event_timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    source_provider = Column(String(64), default="clm-core", nullable=False)
    historical_status = Column(String(32), default="current", nullable=False)
    data_origin = Column(String(16), default="mock", nullable=False, index=True)  # "mock" or "live"


class PlatformSettings(Base):
    __tablename__ = "platform_settings"

    id = Column(Integer, primary_key=True, index=True)
    mock_data_enabled = Column(Boolean, nullable=False, default=True)
    azure_auth_enabled = Column(Boolean, nullable=False, default=False)
    azure_auth_method = Column(String(32), nullable=True)  # "az_cli" | "service_principal"
    azure_tenant_id = Column(String(128), nullable=True)
    azure_client_id = Column(String(128), nullable=True)
    azure_principal_name = Column(String(160), nullable=True)
    azure_subscriptions = Column(JSON, nullable=False, default=list)
    azure_last_synced_at = Column(DateTime(timezone=True), nullable=True)
    azure_last_error = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class CloudAccount(Base, AuditMetadataMixin):
    __tablename__ = "cloud_accounts"

    id = Column(Integer, primary_key=True, index=True)
    provider = Column(String(32), nullable=False, index=True)  # Azure, AWS, GCP, On-Prem, External
    account_name = Column(String(128), nullable=False)
    account_identifier = Column(String(128), nullable=False, unique=True)  # subscription/account/project
    tenant_or_org = Column(String(128), nullable=True)
    region = Column(String(64), nullable=False, default="global")
    services_enabled = Column(JSON, nullable=False, default=list)
    discovery_method = Column(String(64), nullable=False)  # Cloud API, SDK, K8s Discovery, VM Agent, TLS Scanner
    connection_status = Column(String(32), nullable=False, default="connected")
    certificates_found = Column(Integer, nullable=False, default=0)
    last_synced_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    certificates = relationship("Certificate", back_populates="cloud_account")
    scan_history = relationship("CertificateScanHistory", back_populates="cloud_account")


class CertificateIssuer(Base, AuditMetadataMixin):
    __tablename__ = "certificate_issuers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False, unique=True)
    organization = Column(String(128), nullable=False)
    ca_type = Column(String(32), nullable=False)  # Public CA, Cloud-Managed CA, Private CA, Self-Signed
    is_approved = Column(Boolean, nullable=False, default=True)
    acme_supported = Column(Boolean, nullable=False, default=False)
    auto_renewal_supported = Column(Boolean, nullable=False, default=True)
    api_integration = Column(String(64), nullable=False, default="REST / ACME")
    annual_cost_usd = Column(Float, nullable=False, default=0.0)
    cost_per_cert_usd = Column(Float, nullable=False, default=0.0)
    active_cert_count = Column(Integer, nullable=False, default=0)
    status = Column(String(32), nullable=False, default="active")

    certificates = relationship("Certificate", back_populates="issuer")


class CertificateOwner(Base, AuditMetadataMixin):
    __tablename__ = "certificate_owners"

    id = Column(Integer, primary_key=True, index=True)
    team_name = Column(String(128), nullable=False)
    business_owner = Column(String(128), nullable=False)
    technical_owner = Column(String(128), nullable=False)
    owner_email = Column(String(160), nullable=False)
    slack_channel = Column(String(64), nullable=True)
    teams_channel = Column(String(64), nullable=True)
    escalation_contact = Column(String(128), nullable=True)

    certificates = relationship("Certificate", back_populates="owner")
    applications = relationship("CertificateApplication", back_populates="owner")


class CertificateApplication(Base, AuditMetadataMixin):
    __tablename__ = "certificate_applications"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    code = Column(String(64), nullable=False, unique=True)
    environment = Column(String(16), nullable=False, index=True)  # Prod, UAT, QA, Dev
    criticality = Column(String(16), nullable=False, default="Tier-1")
    business_unit = Column(String(64), nullable=False)
    owner_id = Column(Integer, ForeignKey("certificate_owners.id"), nullable=True)
    dependent_endpoints_count = Column(Integer, nullable=False, default=1)
    outage_impact = Column(Text, nullable=False)
    components_json = Column(JSON, nullable=False, default=list)

    owner = relationship("CertificateOwner", back_populates="applications")
    certificates = relationship("Certificate", back_populates="application")
    deployments = relationship("CertificateDeployment", back_populates="application")


class Certificate(Base, AuditMetadataMixin):
    __tablename__ = "certificates"

    id = Column(Integer, primary_key=True, index=True)
    cert_uid = Column(String(64), nullable=False, unique=True, index=True)
    name = Column(String(160), nullable=False, index=True)
    thumbprint = Column(String(128), nullable=False, index=True)
    serial_number = Column(String(128), nullable=False)

    # Domain
    common_name = Column(String(255), nullable=False, index=True)
    sans = Column(JSON, nullable=False, default=list)
    is_wildcard = Column(Boolean, nullable=False, default=False)

    # Issuer
    issuer_id = Column(Integer, ForeignKey("certificate_issuers.id"), nullable=True)
    ca_name = Column(String(128), nullable=False)
    issuer_organization = Column(String(128), nullable=False)

    # Validity
    valid_from = Column(DateTime(timezone=True), nullable=False)
    valid_until = Column(DateTime(timezone=True), nullable=False, index=True)
    days_remaining = Column(Integer, nullable=False, index=True)

    # Algorithm & Type
    key_algorithm = Column(String(32), nullable=False)  # RSA, ECDSA
    key_size = Column(Integer, nullable=False)  # 2048, 4096, 256, 384, 1024
    signature_algorithm = Column(String(64), nullable=False)  # SHA256withRSA, SHA1withRSA, ECDSA-SHA384
    cert_type = Column(String(32), nullable=False)  # DV, OV, EV, Wildcard, Self-Signed

    # Location
    cloud_provider = Column(String(32), nullable=False, index=True)  # Azure, AWS, GCP, On-Prem, External
    tenant = Column(String(128), nullable=True)
    subscription_or_account = Column(String(128), nullable=True)
    region = Column(String(64), nullable=False, default="global")
    cloud_account_id = Column(Integer, ForeignKey("cloud_accounts.id"), nullable=True)
    is_cloud_managed = Column(Boolean, nullable=False, default=True)
    is_shadow = Column(Boolean, nullable=False, default=False)

    # Ownership & Mapping
    owner_id = Column(Integer, ForeignKey("certificate_owners.id"), nullable=True)
    application_id = Column(Integer, ForeignKey("certificate_applications.id"), nullable=True)
    environment = Column(String(16), nullable=False, default="Prod")

    # Lifecycle & Renewal
    lifecycle_status = Column(String(32), nullable=False, default="active", index=True)  # active, expired, pending, revoked, renewed
    auto_renewal_enabled = Column(Boolean, nullable=False, default=False)
    renewal_date = Column(DateTime(timezone=True), nullable=True)
    renewal_status = Column(String(32), nullable=False, default="idle")  # idle, scheduled, pending_approval, in_progress, completed, failed

    # Security & Compliance
    security_score = Column(Integer, nullable=False, default=100)
    risk_level = Column(String(16), nullable=False, default="Low")  # Critical, High, Medium, Low
    weak_algorithm = Column(Boolean, nullable=False, default=False)
    invalid_chain = Column(Boolean, nullable=False, default=False)
    hostname_mismatch = Column(Boolean, nullable=False, default=False)
    revocation_status = Column(String(32), nullable=False, default="good")  # good, revoked, unknown
    ct_logged = Column(Boolean, nullable=False, default=True)
    ct_log_reference = Column(String(128), nullable=True)
    # Architectural decision: ONLY store key storage reference, NEVER private key material
    private_key_storage_ref = Column(String(255), nullable=False)
    private_key_protected = Column(Boolean, nullable=False, default=True)

    # Monitoring & Timestamps
    discovery_source = Column(String(128), nullable=False)
    last_scanned_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    next_scan_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    last_validated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    last_discovered_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    cert_created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    cert_modified_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    config_history = Column(JSON, nullable=False, default=list)

    cloud_account = relationship("CloudAccount", back_populates="certificates")
    issuer = relationship("CertificateIssuer", back_populates="certificates")
    owner = relationship("CertificateOwner", back_populates="certificates")
    application = relationship("CertificateApplication", back_populates="certificates")
    domains = relationship("CertificateDomain", back_populates="certificate", cascade="all, delete-orphan")
    deployments = relationship("CertificateDeployment", back_populates="certificate", cascade="all, delete-orphan")
    renewals = relationship("CertificateRenewal", back_populates="certificate", cascade="all, delete-orphan")
    alerts = relationship("CertificateAlert", back_populates="certificate", cascade="all, delete-orphan")
    security_findings = relationship("CertificateSecurityFinding", back_populates="certificate", cascade="all, delete-orphan")
    audit_logs = relationship("CertificateAuditLog", back_populates="certificate", cascade="all, delete-orphan")


class CertificateDomain(Base, AuditMetadataMixin):
    __tablename__ = "certificate_domains"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False, index=True)
    domain_name = Column(String(255), nullable=False, index=True)
    is_primary = Column(Boolean, nullable=False, default=False)
    is_wildcard = Column(Boolean, nullable=False, default=False)
    validation_status = Column(String(32), nullable=False, default="valid")  # valid, mismatch, unverified
    last_checked_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    certificate = relationship("Certificate", back_populates="domains")


class CertificateDeployment(Base, AuditMetadataMixin):
    __tablename__ = "certificate_deployments"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False, index=True)
    application_id = Column(Integer, ForeignKey("certificate_applications.id"), nullable=True)
    cloud_provider = Column(String(32), nullable=False)
    service_type = Column(String(64), nullable=False)  # Key Vault, App Gateway, Front Door, AKS, ACM, ALB, CloudFront, Nginx, K8s Ingress, etc.
    resource_name = Column(String(160), nullable=False)
    resource_id = Column(String(255), nullable=False)
    component_role = Column(String(64), nullable=False, default="Ingress")  # Frontend, API Gateway, Backend, Load Balancer, Internal service
    environment = Column(String(16), nullable=False, default="Prod")
    region = Column(String(64), nullable=False, default="eastus")
    endpoint_url = Column(String(255), nullable=True)
    port = Column(Integer, nullable=False, default=443)
    deployment_status = Column(String(32), nullable=False, default="verified")  # verified, mismatch, missing, pending_rollout
    served_thumbprint = Column(String(128), nullable=True)
    last_verified_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    certificate = relationship("Certificate", back_populates="deployments")
    application = relationship("CertificateApplication", back_populates="deployments")


class CertificateRenewal(Base, AuditMetadataMixin):
    __tablename__ = "certificate_renewals"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False, index=True)
    workflow_uid = Column(String(64), nullable=False, unique=True)
    stage = Column(String(32), nullable=False, default="pending_approval")
    # stages: expiry_detected, pending_approval, approved, ca_renewing, deploying, verifying, completed, failed, rolled_back
    requested_by = Column(String(128), nullable=False)
    approved_by = Column(String(128), nullable=True)
    ca_provider = Column(String(128), nullable=False)
    requires_human_approval = Column(Boolean, nullable=False, default=True)
    total_targets = Column(Integer, nullable=False, default=1)
    verified_targets = Column(Integer, nullable=False, default=0)
    previous_thumbprint = Column(String(128), nullable=False)
    new_thumbprint = Column(String(128), nullable=True)
    rollback_available = Column(Boolean, nullable=False, default=True)
    failure_reason = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    initiated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    certificate = relationship("Certificate", back_populates="renewals")


class CertificateAlert(Base, AuditMetadataMixin):
    __tablename__ = "certificate_alerts"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False, index=True)
    alert_type = Column(String(64), nullable=False, index=True)
    threshold_days = Column(Integer, nullable=True)
    severity = Column(String(16), nullable=False, index=True)  # Critical, High, Medium, Low, Informational
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    recommended_action = Column(String(160), nullable=False)
    status = Column(String(32), nullable=False, default="open")  # open, acknowledged, resolved, escalated
    channels_notified = Column(JSON, nullable=False, default=list)  # ["Email", "Teams", "Slack"]
    triggered_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    certificate = relationship("Certificate", back_populates="alerts")


class CertificateSecurityFinding(Base, AuditMetadataMixin):
    __tablename__ = "certificate_security_findings"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False, index=True)
    check_category = Column(String(64), nullable=False, index=True)
    severity = Column(String(16), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    remediation = Column(Text, nullable=False)
    status = Column(String(32), nullable=False, default="open")  # open, resolved, suppressed
    detected_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    certificate = relationship("Certificate", back_populates="security_findings")


class CertificatePolicy(Base, AuditMetadataMixin):
    __tablename__ = "certificate_policies"

    id = Column(Integer, primary_key=True, index=True)
    policy_code = Column(String(64), nullable=False, unique=True)
    name = Column(String(160), nullable=False)
    category = Column(String(64), nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(String(16), nullable=False, default="High")
    enabled = Column(Boolean, nullable=False, default=True)
    rule_config = Column(JSON, nullable=False, default=dict)
    compliance_rate = Column(Float, nullable=False, default=100.0)
    violation_count = Column(Integer, nullable=False, default=0)


class CertificateAuditLog(Base, AuditMetadataMixin):
    __tablename__ = "certificate_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=True, index=True)
    actor = Column(String(128), nullable=False)
    action = Column(String(64), nullable=False, index=True)
    resource_affected = Column(String(200), nullable=False)
    validation_succeeded = Column(Boolean, nullable=False, default=True)
    previous_state = Column(JSON, nullable=True)
    new_state = Column(JSON, nullable=True)
    details = Column(Text, nullable=False)

    certificate = relationship("Certificate", back_populates="audit_logs")


class CertificateScanHistory(Base, AuditMetadataMixin):
    __tablename__ = "certificate_scan_history"

    id = Column(Integer, primary_key=True, index=True)
    cloud_account_id = Column(Integer, ForeignKey("cloud_accounts.id"), nullable=True, index=True)
    scan_type = Column(String(64), nullable=False)  # Cloud API, Endpoint TLS, K8s Discovery, VM Agent, Scheduled
    target = Column(String(200), nullable=False)
    status = Column(String(32), nullable=False, default="completed")
    certs_discovered = Column(Integer, nullable=False, default=0)
    new_certs = Column(Integer, nullable=False, default=0)
    findings_detected = Column(Integer, nullable=False, default=0)
    duration_ms = Column(Integer, nullable=False, default=450)
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    summary = Column(Text, nullable=False)

    cloud_account = relationship("CloudAccount", back_populates="scan_history")


class AutomationRule(Base, AuditMetadataMixin):
    __tablename__ = "automation_rules"

    id = Column(Integer, primary_key=True, index=True)
    rule_code = Column(String(64), nullable=False, unique=True)
    name = Column(String(160), nullable=False)
    capability = Column(String(64), nullable=False)
    # discover_ssl, monitor_expiry, identify_invalid, track_issuer_validity,
    # send_notifications, create_tickets, automate_approved_renewals, verify_post_renewal
    description = Column(Text, nullable=False)
    enabled = Column(Boolean, nullable=False, default=True)
    schedule_cron = Column(String(64), nullable=False, default="Every 15 mins")
    last_run_at = Column(DateTime(timezone=True), nullable=True)
    last_status = Column(String(32), nullable=False, default="idle")  # idle, success, failed
    last_summary = Column(Text, nullable=True)
    total_runs = Column(Integer, nullable=False, default=0)


class AutomationRun(Base, AuditMetadataMixin):
    __tablename__ = "automation_runs"

    id = Column(Integer, primary_key=True, index=True)
    rule_id = Column(Integer, ForeignKey("automation_rules.id"), nullable=True, index=True)
    run_uid = Column(String(64), nullable=False, unique=True)
    capability = Column(String(64), nullable=False)
    trigger_type = Column(String(32), nullable=False, default="manual")  # scheduled, manual, pipeline
    status = Column(String(32), nullable=False, default="completed")
    items_processed = Column(Integer, nullable=False, default=0)
    actions_taken = Column(Integer, nullable=False, default=0)
    duration_ms = Column(Integer, nullable=False, default=120)
    summary = Column(Text, nullable=False)
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class RenewalTicket(Base, AuditMetadataMixin):
    __tablename__ = "renewal_tickets"

    id = Column(Integer, primary_key=True, index=True)
    ticket_key = Column(String(64), nullable=False, unique=True, index=True)  # e.g. CLM-TKT-1001
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False, index=True)
    renewal_id = Column(Integer, ForeignKey("certificate_renewals.id"), nullable=True)
    title = Column(String(220), nullable=False)
    priority = Column(String(16), nullable=False, default="High")  # Critical, High, Medium, Low
    status = Column(String(32), nullable=False, default="open")  # open, in_progress, approved, verified_closed
    assigned_team = Column(String(128), nullable=False)
    external_itsm_system = Column(String(64), nullable=False, default="Jira / ServiceNow Sync")
    due_date = Column(DateTime(timezone=True), nullable=False)
    created_by = Column(String(128), nullable=False, default="clm-ticket-automation")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    closed_at = Column(DateTime(timezone=True), nullable=True)


class NotificationDispatch(Base, AuditMetadataMixin):
    __tablename__ = "notification_dispatches"

    id = Column(Integer, primary_key=True, index=True)
    certificate_id = Column(Integer, ForeignKey("certificates.id"), nullable=False, index=True)
    alert_id = Column(Integer, ForeignKey("certificate_alerts.id"), nullable=True)
    channel = Column(String(32), nullable=False)  # Email, Slack, Teams
    recipient = Column(String(160), nullable=False)
    severity = Column(String(16), nullable=False)
    subject = Column(String(220), nullable=False)
    body_preview = Column(Text, nullable=False)
    delivery_status = Column(String(32), nullable=False, default="sent")  # sent, failed
    dispatched_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
