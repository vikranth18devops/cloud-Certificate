from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.engines.data_scope import apply_origin_filter
from app.engines.policy_engine import evaluate_policies
from app.models import (
    Certificate,
    CertificateAlert,
    CertificatePolicy,
    CertificateRenewal,
    CertificateScanHistory,
    CloudAccount,
)
from app.schemas import AlertOut, OverviewResponse, RenewalOut, ScanHistoryOut

router = APIRouter(tags=["Dashboard"])


@router.get("/overview", response_model=OverviewResponse)
def get_overview(db: Session = Depends(get_db)):
    certs = apply_origin_filter(db.query(Certificate), Certificate, db).all()
    total = len(certs)
    active = sum(1 for c in certs if c.lifecycle_status in ("active", "renewed"))
    expiring_30 = sum(1 for c in certs if 0 < c.days_remaining <= 30)
    expiring_7 = sum(1 for c in certs if 0 < c.days_remaining <= 7)
    expired = sum(1 for c in certs if c.days_remaining <= 0 or c.lifecycle_status == "expired")
    revoked = sum(1 for c in certs if c.lifecycle_status == "revoked" or c.revocation_status == "revoked")
    shadow = sum(1 for c in certs if c.is_shadow)
    orphan = sum(1 for c in certs if c.owner_id is None)

    renewals = (
        apply_origin_filter(db.query(CertificateRenewal), CertificateRenewal, db)
        .order_by(CertificateRenewal.initiated_at.desc())
        .all()
    )
    finished_renewals = [r for r in renewals if r.stage in ("completed", "failed")]
    if finished_renewals:
        succeeded = sum(1 for r in finished_renewals if r.stage == "completed")
        renewal_rate = round((succeeded / len(finished_renewals)) * 100.0, 1)
    else:
        renewal_rate = 100.0

    avg_security = round(sum(c.security_score for c in certs) / total, 1) if total else 100.0
    evaluate_policies(db)
    policies = db.query(CertificatePolicy).filter(CertificatePolicy.enabled.is_(True)).all()
    compliance_score = round(
        sum(p.compliance_rate for p in policies) / max(len(policies), 1), 1
    )

    provider_counts = Counter(c.cloud_provider for c in certs)
    provider_distribution = [
        {"provider": p, "count": cnt}
        for p, cnt in sorted(provider_counts.items(), key=lambda x: -x[1])
    ]

    env_counts = Counter(c.environment for c in certs)
    environment_distribution = [
        {"environment": env, "count": cnt}
        for env, cnt in sorted(env_counts.items(), key=lambda x: -x[1])
    ]

    lifecycle_counts = Counter(c.lifecycle_status for c in certs)
    lifecycle_distribution = [
        {"status": st, "count": cnt} for st, cnt in lifecycle_counts.items()
    ]

    expiry_buckets = [
        {"bucket": "Expired", "count": sum(1 for c in certs if c.days_remaining <= 0)},
        {"bucket": "0-7d", "count": sum(1 for c in certs if 0 < c.days_remaining <= 7)},
        {"bucket": "8-15d", "count": sum(1 for c in certs if 7 < c.days_remaining <= 15)},
        {"bucket": "16-30d", "count": sum(1 for c in certs if 15 < c.days_remaining <= 30)},
        {"bucket": "31-60d", "count": sum(1 for c in certs if 30 < c.days_remaining <= 60)},
        {"bucket": "61-90d", "count": sum(1 for c in certs if 60 < c.days_remaining <= 90)},
        {"bucket": "90d+", "count": sum(1 for c in certs if c.days_remaining > 90)},
    ]

    alerts = (
        apply_origin_filter(
            db.query(CertificateAlert).filter(CertificateAlert.status == "open"),
            CertificateAlert,
            db,
        )
        .order_by(CertificateAlert.triggered_at.desc())
        .all()
    )
    sev_order = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3, "Informational": 4}
    alerts_sorted = sorted(alerts, key=lambda a: sev_order.get(a.severity, 9))[:8]
    cert_map = {c.id: c for c in certs}
    critical_alerts = [
        AlertOut(
            id=a.id,
            certificate_id=a.certificate_id,
            certificate_name=cert_map[a.certificate_id].name if a.certificate_id in cert_map else None,
            common_name=cert_map[a.certificate_id].common_name if a.certificate_id in cert_map else None,
            cloud_provider=cert_map[a.certificate_id].cloud_provider if a.certificate_id in cert_map else None,
            days_remaining=cert_map[a.certificate_id].days_remaining if a.certificate_id in cert_map else None,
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
        for a in alerts_sorted
    ]

    acct_map = {
        a.id: a.account_name
        for a in apply_origin_filter(db.query(CloudAccount), CloudAccount, db).all()
    }
    scans = (
        apply_origin_filter(db.query(CertificateScanHistory), CertificateScanHistory, db)
        .order_by(CertificateScanHistory.started_at.desc())
        .limit(5)
        .all()
    )
    recent_scans = [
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

    recent_renewals = [
        RenewalOut(
            id=r.id,
            certificate_id=r.certificate_id,
            certificate_name=cert_map[r.certificate_id].name if r.certificate_id in cert_map else None,
            common_name=cert_map[r.certificate_id].common_name if r.certificate_id in cert_map else None,
            cloud_provider=cert_map[r.certificate_id].cloud_provider if r.certificate_id in cert_map else None,
            environment=cert_map[r.certificate_id].environment if r.certificate_id in cert_map else None,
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
        for r in renewals[:5]
    ]

    return OverviewResponse(
        total_certificates=total,
        active_certificates=active,
        expiring_in_30_days=expiring_30,
        expiring_in_7_days=expiring_7,
        expired_certificates=expired,
        revoked_certificates=revoked,
        renewal_success_rate=renewal_rate,
        average_security_score=avg_security,
        compliance_score=compliance_score,
        shadow_certificates=shadow,
        orphan_certificates=orphan,
        provider_distribution=provider_distribution,
        environment_distribution=environment_distribution,
        lifecycle_distribution=lifecycle_distribution,
        expiry_buckets=expiry_buckets,
        critical_alerts=critical_alerts,
        recent_scans=recent_scans,
        recent_renewals=recent_renewals,
    )
