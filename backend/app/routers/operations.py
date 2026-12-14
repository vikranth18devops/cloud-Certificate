from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.engines.azure_connector import (
    authenticate_azure_portal,
    check_active_az_cli_session,
    disconnect_azure_portal,
    sync_existing_azure_session,
)
from app.engines.data_scope import apply_origin_filter, get_platform_settings, is_mock_enabled
from app.engines.discovery import scan_live_tls_endpoint, trigger_cloud_discovery_sync
from app.engines.expiry_monitor import DEFAULT_EXPIRY_THRESHOLDS, evaluate_expiry_and_alerts
from app.engines.policy_engine import evaluate_policies
from app.engines.renewal_engine import execute_renewal_step, initiate_renewal, rollback_renewal
from app.engines.security_assessment import run_full_security_assessment
from app.models import (
    Certificate,
    CertificateAlert,
    CertificateApplication,
    CertificateAuditLog,
    CertificateIssuer,
    CertificateOwner,
    CertificatePolicy,
    CertificateRenewal,
    CertificateScanHistory,
    CertificateSecurityFinding,
    CloudAccount,
    NotificationDispatch,
    RenewalTicket,
)
from app.engines.automation_engine import (
    ensure_default_automation_rules,
    run_all_automations,
    run_automation_capability,
)
from app.schemas import (
    AlertOut,
    ApplicationOut,
    AuditLogOut,
    AutomationRuleOut,
    AutomationRuleUpdate,
    AutomationRunOut,
    AzureAuthRequest,
    CloudAccountOut,
    DiscoveryTriggerRequest,
    EndpointScanRequest,
    IssuerOut,
    IssuerValidityRecordOut,
    MockToggleRequest,
    NotificationDispatchOut,
    OwnerOut,
    PlatformSettingsOut,
    PolicyOut,
    PolicyUpdateRequest,
    RenewalActionRequest,
    RenewalInitiateRequest,
    RenewalOut,
    RenewalTicketOut,
    ScanHistoryOut,
    SecurityFindingOut,
)

router = APIRouter(tags=["CLM Operations"])


# ---- Tab 3: Expiry Management & Alerts ----
@router.get("/alerts", response_model=list[AlertOut])
def list_alerts(
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    certs = {c.id: c for c in apply_origin_filter(db.query(Certificate), Certificate, db).all()}
    q = apply_origin_filter(db.query(CertificateAlert), CertificateAlert, db)
    if severity and severity != "All":
        q = q.filter(CertificateAlert.severity == severity)
    if status and status != "All":
        q = q.filter(CertificateAlert.status == status)
    alerts = q.order_by(CertificateAlert.triggered_at.desc()).all()
    return [
        AlertOut(
            id=a.id,
            certificate_id=a.certificate_id,
            certificate_name=certs[a.certificate_id].name if a.certificate_id in certs else None,
            common_name=certs[a.certificate_id].common_name if a.certificate_id in certs else None,
            cloud_provider=certs[a.certificate_id].cloud_provider if a.certificate_id in certs else None,
            days_remaining=certs[a.certificate_id].days_remaining if a.certificate_id in certs else None,
            alert_type=a.alert_type,
            threshold_days=a.threshold_days,
            severity=a.severity,
            title=a.title,
            message=a.message,
            recommended_action=a.recommended_action,
            status=a.status,
            channels_notified=a.channels_notified or [],
            triggered_at=a.triggered_at,
            resolved_at=a.resolved_at,
        )
        for a in alerts
    ]


@router.get("/alerts/thresholds")
def get_expiry_thresholds():
    return [
        {"days": d, "severity": s, "action": a, "channels": ch}
        for d, s, a, ch in DEFAULT_EXPIRY_THRESHOLDS
    ]


@router.post("/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(CertificateAlert).filter(CertificateAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = "acknowledged"
    db.add(
        CertificateAuditLog(
            certificate_id=alert.certificate_id,
            actor="sre-oncall@cloudsecops360.io",
            action="ALERT_ACKNOWLEDGED",
            resource_affected=alert.title,
            validation_succeeded=True,
            details=f"Acknowledged {alert.severity} alert: {alert.title}",
            source_provider=alert.source_provider,
        )
    )
    db.commit()
    return {"status": "acknowledged", "id": alert.id}


@router.post("/alerts/evaluate")
def run_expiry_evaluation(db: Session = Depends(get_db)):
    return evaluate_expiry_and_alerts(db)


# ---- Tab 4: Security Assessment ----
@router.get("/security/findings", response_model=list[SecurityFindingOut])
def list_security_findings(
    severity: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    certs = {c.id: c for c in apply_origin_filter(db.query(Certificate), Certificate, db).all()}
    q = apply_origin_filter(
        db.query(CertificateSecurityFinding).filter(CertificateSecurityFinding.status == "open"),
        CertificateSecurityFinding,
        db,
    )
    if severity and severity != "All":
        q = q.filter(CertificateSecurityFinding.severity == severity)
    if category and category != "All":
        q = q.filter(CertificateSecurityFinding.check_category == category)
    findings = q.order_by(CertificateSecurityFinding.detected_at.desc()).all()
    return [
        SecurityFindingOut(
            id=f.id,
            certificate_id=f.certificate_id,
            certificate_name=certs[f.certificate_id].name if f.certificate_id in certs else None,
            common_name=certs[f.certificate_id].common_name if f.certificate_id in certs else None,
            cloud_provider=certs[f.certificate_id].cloud_provider if f.certificate_id in certs else None,
            check_category=f.check_category,
            severity=f.severity,
            title=f.title,
            description=f.description,
            remediation=f.remediation,
            status=f.status,
            detected_at=f.detected_at,
        )
        for f in findings
    ]


@router.post("/security/assess")
def run_security_scan(db: Session = Depends(get_db)):
    res = run_full_security_assessment(db)
    evaluate_policies(db)
    return res


# ---- Tab 5: Cloud & Infrastructure Discovery ----
@router.get("/discovery/accounts", response_model=list[CloudAccountOut])
def list_cloud_accounts(db: Session = Depends(get_db)):
    return apply_origin_filter(db.query(CloudAccount), CloudAccount, db).order_by(CloudAccount.provider.asc()).all()


@router.get("/discovery/scans", response_model=list[ScanHistoryOut])
def list_scan_history(db: Session = Depends(get_db)):
    acct_map = {a.id: a.account_name for a in apply_origin_filter(db.query(CloudAccount), CloudAccount, db).all()}
    scans = (
        apply_origin_filter(db.query(CertificateScanHistory), CertificateScanHistory, db)
        .order_by(CertificateScanHistory.started_at.desc())
        .limit(30)
        .all()
    )
    return [
        ScanHistoryOut(
            id=s.id,
            cloud_account_id=s.cloud_account_id,
            account_name=acct_map.get(s.cloud_account_id),
            scan_type=s.scan_type,
            target=s.target,
            status=s.status,
            certs_discovered=s.certs_discovered,
            new_certs=s.new_certs,
            findings_detected=s.findings_detected,
            duration_ms=s.duration_ms,
            started_at=s.started_at,
            completed_at=s.completed_at,
            summary=s.summary,
        )
        for s in scans
    ]


@router.post("/discovery/sync")
def sync_discovery(payload: DiscoveryTriggerRequest, db: Session = Depends(get_db)):
    scans = trigger_cloud_discovery_sync(
        db,
        cloud_account_id=payload.cloud_account_id,
        provider=payload.provider,
        actor=payload.actor,
    )
    return {"synced_sources": len(scans)}


@router.post("/discovery/scan-endpoint")
def scan_endpoint(payload: EndpointScanRequest, db: Session = Depends(get_db)):
    try:
        return scan_live_tls_endpoint(
            db,
            hostname=payload.hostname,
            port=payload.port,
            environment=payload.environment,
            owner_id=payload.owner_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---- Tab 6: Application Mapping ----
@router.get("/applications", response_model=list[ApplicationOut])
def list_applications(db: Session = Depends(get_db)):
    apps = apply_origin_filter(
        db.query(CertificateApplication).options(
            joinedload(CertificateApplication.owner), joinedload(CertificateApplication.certificates)
        ),
        CertificateApplication,
        db,
    ).all()
    mock_on = is_mock_enabled(db)
    risk_rank = {"Critical": 4, "High": 3, "Medium": 2, "Low": 1}
    result: list[ApplicationOut] = []
    for app in apps:
        certs = [c for c in app.certificates if mock_on or c.data_origin == "live"]
        exp_soon = sum(1 for c in certs if c.days_remaining <= 30)
        highest = "Low"
        for c in certs:
            if risk_rank.get(c.risk_level, 0) > risk_rank.get(highest, 0):
                highest = c.risk_level
        result.append(
            ApplicationOut(
                id=app.id,
                name=app.name,
                code=app.code,
                environment=app.environment,
                criticality=app.criticality,
                business_unit=app.business_unit,
                dependent_endpoints_count=app.dependent_endpoints_count,
                outage_impact=app.outage_impact,
                owner=app.owner,
                components_json=app.components_json or [],
                certificates_count=len(certs),
                expiring_soon_count=exp_soon,
                highest_risk=highest,
                mapped_certificates=[
                    {
                        "id": c.id,
                        "cert_uid": c.cert_uid,
                        "name": c.name,
                        "common_name": c.common_name,
                        "cloud_provider": c.cloud_provider,
                        "days_remaining": c.days_remaining,
                        "lifecycle_status": c.lifecycle_status,
                        "risk_level": c.risk_level,
                    }
                    for c in certs
                ],
            )
        )
    return result


@router.get("/owners", response_model=list[OwnerOut])
def list_owners(db: Session = Depends(get_db)):
    return apply_origin_filter(db.query(CertificateOwner), CertificateOwner, db).all()


# ---- Tab 7: Renewal Automation ----
def _renewal_to_out(r: CertificateRenewal, cert_map: dict[int, Certificate]) -> RenewalOut:
    c = cert_map.get(r.certificate_id)
    return RenewalOut(
        id=r.id,
        certificate_id=r.certificate_id,
        certificate_name=c.name if c else None,
        common_name=c.common_name if c else None,
        cloud_provider=c.cloud_provider if c else None,
        environment=c.environment if c else None,
        workflow_uid=r.workflow_uid,
        stage=r.stage,
        requested_by=r.requested_by,
        approved_by=r.approved_by,
        ca_provider=r.ca_provider,
        requires_human_approval=r.requires_human_approval,
        total_targets=r.total_targets,
        verified_targets=r.verified_targets,
        previous_thumbprint=r.previous_thumbprint,
        new_thumbprint=r.new_thumbprint,
        rollback_available=r.rollback_available,
        failure_reason=r.failure_reason,
        notes=r.notes,
        initiated_at=r.initiated_at,
        approved_at=r.approved_at,
        completed_at=r.completed_at,
    )


@router.get("/renewals", response_model=list[RenewalOut])
def list_renewals(db: Session = Depends(get_db)):
    certs = {c.id: c for c in apply_origin_filter(db.query(Certificate), Certificate, db).all()}
    renewals = (
        apply_origin_filter(db.query(CertificateRenewal), CertificateRenewal, db)
        .order_by(CertificateRenewal.initiated_at.desc())
        .all()
    )
    return [_renewal_to_out(r, certs) for r in renewals]


@router.post("/renewals", response_model=RenewalOut, status_code=201)
def create_renewal(payload: RenewalInitiateRequest, db: Session = Depends(get_db)):
    try:
        renewal = initiate_renewal(
            db,
            certificate_id=payload.certificate_id,
            requested_by=payload.requested_by,
            requires_human_approval=payload.requires_human_approval,
            notes=payload.notes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    certs = {c.id: c for c in db.query(Certificate).all()}
    return _renewal_to_out(renewal, certs)


@router.post("/renewals/{renewal_id}/approve-execute", response_model=RenewalOut)
def approve_and_execute_renewal(
    renewal_id: int, payload: RenewalActionRequest, db: Session = Depends(get_db)
):
    try:
        renewal = execute_renewal_step(
            db,
            renewal_id=renewal_id,
            actor=payload.actor,
            notes=payload.notes,
            simulate_failure=payload.simulate_failure,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    certs = {c.id: c for c in db.query(Certificate).all()}
    return _renewal_to_out(renewal, certs)


@router.post("/renewals/{renewal_id}/rollback", response_model=RenewalOut)
def rollback_renewal_workflow(
    renewal_id: int, payload: RenewalActionRequest, db: Session = Depends(get_db)
):
    try:
        renewal = rollback_renewal(db, renewal_id=renewal_id, actor=payload.actor, notes=payload.notes)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    certs = {c.id: c for c in db.query(Certificate).all()}
    return _renewal_to_out(renewal, certs)


# ---- Tab 8: Certificate Authorities ----
@router.get("/issuers", response_model=list[IssuerOut])
def list_issuers(db: Session = Depends(get_db)):
    certs = apply_origin_filter(db.query(Certificate), Certificate, db).all()
    issuers = apply_origin_filter(db.query(CertificateIssuer), CertificateIssuer, db).all()
    for iss in issuers:
        iss.active_cert_count = sum(1 for c in certs if c.issuer_id == iss.id or c.ca_name == iss.name)
    return issuers


# ---- Tab 9: Governance & Compliance ----
@router.get("/policies", response_model=list[PolicyOut])
def list_policies(db: Session = Depends(get_db)):
    return evaluate_policies(db)


@router.patch("/policies/{policy_id}", response_model=PolicyOut)
def update_policy(policy_id: int, payload: PolicyUpdateRequest, db: Session = Depends(get_db)):
    policy = db.query(CertificatePolicy).filter(CertificatePolicy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    if payload.enabled is not None:
        policy.enabled = payload.enabled
    if payload.severity is not None:
        policy.severity = payload.severity
    if payload.rule_config is not None:
        policy.rule_config = payload.rule_config
    db.add(
        CertificateAuditLog(
            actor="secops-admin@cloudsecops360.io",
            action="POLICY_UPDATED",
            resource_affected=f"{policy.policy_code} - {policy.name}",
            validation_succeeded=True,
            new_state={"enabled": policy.enabled, "severity": policy.severity},
            details=f"Updated governance policy {policy.policy_code} configuration.",
            source_provider="CLM-Governance",
            event_timestamp=datetime.now(timezone.utc),
        )
    )
    db.commit()
    evaluate_policies(db)
    db.refresh(policy)
    return policy


# ---- Tab 10: Audit History ----
@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    action: Optional[str] = Query(default=None),
    limit: int = Query(default=100, le=300),
    db: Session = Depends(get_db),
):
    certs = {c.id: c.name for c in apply_origin_filter(db.query(Certificate), Certificate, db).all()}
    q = apply_origin_filter(db.query(CertificateAuditLog), CertificateAuditLog, db)
    if action and action != "All":
        q = q.filter(CertificateAuditLog.action == action)
    logs = q.order_by(CertificateAuditLog.event_timestamp.desc()).limit(limit).all()
    return [
        AuditLogOut(
            id=l.id,
            certificate_id=l.certificate_id,
            certificate_name=certs.get(l.certificate_id),
            actor=l.actor,
            action=l.action,
            resource_affected=l.resource_affected,
            validation_succeeded=l.validation_succeeded,
            previous_state=l.previous_state,
            new_state=l.new_state,
            details=l.details,
            event_timestamp=l.event_timestamp,
        )
        for l in logs
    ]


# ---- Platform Settings: Mock Data Toggle & Azure Portal Authentication ----
@router.get("/settings", response_model=PlatformSettingsOut)
def get_settings(db: Session = Depends(get_db)):
    return get_platform_settings(db)


@router.patch("/settings/mock-data", response_model=PlatformSettingsOut)
def toggle_mock_data(payload: MockToggleRequest, db: Session = Depends(get_db)):
    cfg = get_platform_settings(db)
    cfg.mock_data_enabled = payload.enabled
    cfg.updated_at = datetime.now(timezone.utc)
    db.add(
        CertificateAuditLog(
            actor="platform-user",
            action="MOCK_DATA_TOGGLED",
            resource_affected="Platform Data Mode",
            validation_succeeded=True,
            new_state={"mock_data_enabled": payload.enabled},
            details=f"Mock data mode {'enabled' if payload.enabled else 'disabled'}.",
            source_provider="CLM-Settings",
            data_origin="live",
        )
    )
    db.commit()
    evaluate_policies(db)
    db.refresh(cfg)
    return cfg


@router.get("/azure/cli-session")
def get_azure_cli_session():
    return check_active_az_cli_session()


@router.post("/azure/authenticate")
def azure_authenticate(payload: AzureAuthRequest, db: Session = Depends(get_db)):
    try:
        result = authenticate_azure_portal(
            db,
            auth_method=payload.auth_method,
            email=payload.email,
            password=payload.password,
            tenant_id=payload.tenant_id,
            client_id=payload.client_id,
            client_secret=payload.client_secret,
            subscription_id=payload.subscription_id,
        )
        if payload.disable_mock_data:
            cfg = get_platform_settings(db)
            cfg.mock_data_enabled = False
            db.commit()
            evaluate_policies(db)
        return result
    except ValueError as exc:
        cfg = get_platform_settings(db)
        cfg.azure_last_error = str(exc)
        db.commit()
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/azure/sync")
def azure_sync_now(db: Session = Depends(get_db)):
    try:
        return sync_existing_azure_session(db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/azure/disconnect", response_model=PlatformSettingsOut)
def azure_disconnect(db: Session = Depends(get_db)):
    return disconnect_azure_portal(db)


# ---- Automations Center (8 Core Capabilities) ----
@router.get("/automations/rules", response_model=list[AutomationRuleOut])
def list_automation_rules(db: Session = Depends(get_db)):
    return ensure_default_automation_rules(db)


@router.patch("/automations/rules/{rule_id}", response_model=AutomationRuleOut)
def update_automation_rule(
    rule_id: int, payload: AutomationRuleUpdate, db: Session = Depends(get_db)
):
    from app.models import AutomationRule

    rule = db.query(AutomationRule).filter(AutomationRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Automation rule not found")
    if payload.enabled is not None:
        rule.enabled = payload.enabled
    if payload.schedule_cron is not None:
        rule.schedule_cron = payload.schedule_cron
    db.commit()
    db.refresh(rule)
    return rule


@router.post("/automations/rules/{rule_id}/run", response_model=AutomationRunOut)
def run_single_automation(rule_id: int, db: Session = Depends(get_db)):
    from app.models import AutomationRule

    rule = db.query(AutomationRule).filter(AutomationRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Automation rule not found")
    return run_automation_capability(db, rule.capability, trigger_type="manual")


@router.post("/automations/run-all", response_model=list[AutomationRunOut])
def trigger_all_automations(db: Session = Depends(get_db)):
    return run_all_automations(db, trigger_type="manual")


@router.get("/automations/runs", response_model=list[AutomationRunOut])
def list_automation_runs(db: Session = Depends(get_db)):
    from app.models import AutomationRun

    return (
        apply_origin_filter(db.query(AutomationRun), AutomationRun, db)
        .order_by(AutomationRun.started_at.desc())
        .limit(40)
        .all()
    )


@router.get("/automations/tickets", response_model=list[RenewalTicketOut])
def list_renewal_tickets(db: Session = Depends(get_db)):
    certs = {c.id: c for c in apply_origin_filter(db.query(Certificate), Certificate, db).all()}
    tickets = (
        apply_origin_filter(db.query(RenewalTicket), RenewalTicket, db)
        .order_by(RenewalTicket.created_at.desc())
        .all()
    )
    return [
        RenewalTicketOut(
            id=t.id,
            ticket_key=t.ticket_key,
            certificate_id=t.certificate_id,
            certificate_name=certs[t.certificate_id].name if t.certificate_id in certs else None,
            common_name=certs[t.certificate_id].common_name if t.certificate_id in certs else None,
            cloud_provider=certs[t.certificate_id].cloud_provider if t.certificate_id in certs else None,
            days_remaining=certs[t.certificate_id].days_remaining if t.certificate_id in certs else None,
            renewal_id=t.renewal_id,
            title=t.title,
            priority=t.priority,
            status=t.status,
            assigned_team=t.assigned_team,
            external_itsm_system=t.external_itsm_system,
            due_date=t.due_date,
            created_by=t.created_by,
            notes=t.notes,
            created_at=t.created_at,
            closed_at=t.closed_at,
        )
        for t in tickets
    ]


@router.get("/automations/notifications", response_model=list[NotificationDispatchOut])
def list_notification_dispatches(db: Session = Depends(get_db)):
    certs = {c.id: c for c in apply_origin_filter(db.query(Certificate), Certificate, db).all()}
    items = (
        apply_origin_filter(db.query(NotificationDispatch), NotificationDispatch, db)
        .order_by(NotificationDispatch.dispatched_at.desc())
        .limit(60)
        .all()
    )
    return [
        NotificationDispatchOut(
            id=n.id,
            certificate_id=n.certificate_id,
            common_name=certs[n.certificate_id].common_name if n.certificate_id in certs else None,
            alert_id=n.alert_id,
            channel=n.channel,
            recipient=n.recipient,
            severity=n.severity,
            subject=n.subject,
            body_preview=n.body_preview,
            delivery_status=n.delivery_status,
            dispatched_at=n.dispatched_at,
        )
        for n in items
    ]


@router.get("/automations/issuer-validity", response_model=list[IssuerValidityRecordOut])
def list_issuer_validity_tracker(db: Session = Depends(get_db)):
    certs = (
        apply_origin_filter(db.query(Certificate), Certificate, db)
        .order_by(Certificate.days_remaining.asc())
        .all()
    )
    approved_map = {i.name: i.is_approved for i in db.query(CertificateIssuer).all()}
    result: list[IssuerValidityRecordOut] = []
    for c in certs:
        lifetime = max((c.valid_until - c.valid_from).days, 0)
        if c.days_remaining <= 0 or c.lifecycle_status in ("expired", "revoked"):
            health = "Invalid / Expired"
        elif c.days_remaining <= 15:
            health = "Critical Window"
        elif c.days_remaining <= 30:
            health = "Renewal Due"
        elif lifetime > 398 or not approved_map.get(c.ca_name, True):
            health = "Policy Warning"
        else:
            health = "Healthy"
        result.append(
            IssuerValidityRecordOut(
                certificate_id=c.id,
                cert_uid=c.cert_uid,
                common_name=c.common_name,
                cloud_provider=c.cloud_provider,
                ca_name=c.ca_name,
                issuer_organization=c.issuer_organization,
                ca_approved=approved_map.get(c.ca_name, False),
                valid_from=c.valid_from,
                valid_until=c.valid_until,
                total_lifetime_days=lifetime,
                days_remaining=c.days_remaining,
                auto_renewal_enabled=c.auto_renewal_enabled,
                lifecycle_status=c.lifecycle_status,
                validity_health=health,
            )
        )
    return result
