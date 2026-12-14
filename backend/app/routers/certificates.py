from datetime import datetime, timedelta, timezone
import hashlib
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.engines.data_scope import apply_origin_filter
from app.engines.expiry_monitor import evaluate_expiry_and_alerts
from app.engines.policy_engine import evaluate_policies
from app.engines.security_assessment import assess_certificate_security
from app.models import (
    Certificate,
    CertificateAuditLog,
    CertificateDomain,
    CertificateIssuer,
)
from app.schemas import (
    AlertOut,
    CertificateCreate,
    CertificateDetailOut,
    CertificateOut,
    SecurityFindingOut,
)

router = APIRouter(prefix="/certificates", tags=["Certificates"])


def _to_cert_out(cert: Certificate) -> CertificateOut:
    return CertificateOut(
        id=cert.id,
        cert_uid=cert.cert_uid,
        name=cert.name,
        thumbprint=cert.thumbprint,
        serial_number=cert.serial_number,
        common_name=cert.common_name,
        sans=cert.sans or [],
        is_wildcard=cert.is_wildcard,
        issuer_id=cert.issuer_id,
        ca_name=cert.ca_name,
        issuer_organization=cert.issuer_organization,
        valid_from=cert.valid_from,
        valid_until=cert.valid_until,
        days_remaining=cert.days_remaining,
        key_algorithm=cert.key_algorithm,
        key_size=cert.key_size,
        signature_algorithm=cert.signature_algorithm,
        cert_type=cert.cert_type,
        cloud_provider=cert.cloud_provider,
        tenant=cert.tenant,
        subscription_or_account=cert.subscription_or_account,
        region=cert.region,
        is_cloud_managed=cert.is_cloud_managed,
        is_shadow=cert.is_shadow,
        environment=cert.environment,
        lifecycle_status=cert.lifecycle_status,
        auto_renewal_enabled=cert.auto_renewal_enabled,
        renewal_date=cert.renewal_date,
        renewal_status=cert.renewal_status,
        security_score=cert.security_score,
        risk_level=cert.risk_level,
        weak_algorithm=cert.weak_algorithm,
        invalid_chain=cert.invalid_chain,
        hostname_mismatch=cert.hostname_mismatch,
        revocation_status=cert.revocation_status,
        ct_logged=cert.ct_logged,
        ct_log_reference=cert.ct_log_reference,
        private_key_storage_ref=cert.private_key_storage_ref,
        private_key_protected=cert.private_key_protected,
        discovery_source=cert.discovery_source,
        last_scanned_at=cert.last_scanned_at,
        next_scan_at=cert.next_scan_at,
        last_validated_at=cert.last_validated_at,
        last_discovered_at=cert.last_discovered_at,
        cert_created_at=cert.cert_created_at,
        cert_modified_at=cert.cert_modified_at,
        config_history=cert.config_history or [],
        owner=cert.owner,
        application=cert.application,
        deployments_count=len(cert.deployments),
        findings_count=sum(1 for f in cert.security_findings if f.status == "open"),
    )


@router.get("", response_model=list[CertificateOut])
def list_certificates(
    provider: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    risk: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    expiring_within_days: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = apply_origin_filter(
        db.query(Certificate).options(
            joinedload(Certificate.owner),
            joinedload(Certificate.application),
            joinedload(Certificate.deployments),
            joinedload(Certificate.security_findings),
        ),
        Certificate,
        db,
    )
    if provider and provider != "All":
        query = query.filter(Certificate.cloud_provider == provider)
    if environment and environment != "All":
        query = query.filter(Certificate.environment == environment)
    if status and status != "All":
        query = query.filter(Certificate.lifecycle_status == status)
    if risk and risk != "All":
        query = query.filter(Certificate.risk_level == risk)
    if expiring_within_days is not None:
        query = query.filter(Certificate.days_remaining <= expiring_within_days)

    certs = query.order_by(Certificate.days_remaining.asc()).all()
    if search:
        s = search.lower()
        certs = [
            c
            for c in certs
            if s in c.name.lower()
            or s in c.common_name.lower()
            or s in c.cert_uid.lower()
            or s in c.ca_name.lower()
            or any(s in san.lower() for san in (c.sans or []))
        ]
    return [_to_cert_out(c) for c in certs]


@router.get("/{certificate_id}", response_model=CertificateDetailOut)
def get_certificate_detail(certificate_id: int, db: Session = Depends(get_db)):
    cert = (
        db.query(Certificate)
        .options(
            joinedload(Certificate.owner),
            joinedload(Certificate.application),
            joinedload(Certificate.domains),
            joinedload(Certificate.deployments),
            joinedload(Certificate.security_findings),
            joinedload(Certificate.alerts),
        )
        .filter(Certificate.id == certificate_id)
        .first()
    )
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found")

    base = _to_cert_out(cert).model_dump()
    base["domains"] = cert.domains
    base["deployments"] = cert.deployments
    base["security_findings"] = [
        SecurityFindingOut(
            id=f.id,
            certificate_id=f.certificate_id,
            certificate_name=cert.name,
            common_name=cert.common_name,
            cloud_provider=cert.cloud_provider,
            check_category=f.check_category,
            severity=f.severity,
            title=f.title,
            description=f.description,
            remediation=f.remediation,
            status=f.status,
            detected_at=f.detected_at,
        )
        for f in cert.security_findings
    ]
    base["alerts"] = [
        AlertOut(
            id=a.id,
            certificate_id=a.certificate_id,
            certificate_name=cert.name,
            common_name=cert.common_name,
            cloud_provider=cert.cloud_provider,
            days_remaining=cert.days_remaining,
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
        for a in cert.alerts
    ]
    return CertificateDetailOut(**base)


@router.post("", response_model=CertificateOut, status_code=201)
def register_certificate(payload: CertificateCreate, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    uid = f"CERT-REG-{uuid.uuid4().hex[:6].upper()}"
    tp_raw = hashlib.sha256(f"{uid}-{payload.common_name}".encode()).hexdigest().upper()
    thumbprint = ":".join(tp_raw[i : i + 2] for i in range(0, 64, 2))

    issuer = db.query(CertificateIssuer).filter(CertificateIssuer.name == payload.ca_name).first()
    valid_until = now + timedelta(days=payload.days_valid)
    sans = payload.sans or [payload.common_name]

    cert = Certificate(
        cert_uid=uid,
        name=payload.name,
        thumbprint=thumbprint,
        serial_number=uuid.uuid4().hex[:20].upper(),
        common_name=payload.common_name,
        sans=sans,
        is_wildcard=payload.common_name.startswith("*.") or any(s.startswith("*.") for s in sans),
        issuer_id=issuer.id if issuer else None,
        ca_name=payload.ca_name,
        issuer_organization=payload.issuer_organization,
        valid_from=now,
        valid_until=valid_until,
        days_remaining=payload.days_valid,
        key_algorithm=payload.key_algorithm,
        key_size=payload.key_size,
        signature_algorithm=payload.signature_algorithm,
        cert_type=payload.cert_type,
        cloud_provider=payload.cloud_provider,
        region=payload.region,
        environment=payload.environment,
        is_cloud_managed=payload.is_cloud_managed,
        auto_renewal_enabled=payload.auto_renewal_enabled,
        renewal_date=valid_until - timedelta(days=30) if payload.auto_renewal_enabled else None,
        private_key_storage_ref=payload.private_key_storage_ref,
        private_key_protected=True,
        discovery_source=payload.discovery_source,
        owner_id=payload.owner_id,
        application_id=payload.application_id,
        cert_created_at=now,
        cert_modified_at=now,
        config_history=[{"timestamp": now.isoformat(), "event": "Registered in CLM", "actor": "platform-user"}],
        source_provider=payload.cloud_provider,
        data_origin="live",
    )
    db.add(cert)
    db.flush()

    for idx, d in enumerate(sans):
        db.add(
            CertificateDomain(
                certificate_id=cert.id,
                domain_name=d,
                is_primary=(idx == 0),
                is_wildcard=d.startswith("*."),
                validation_status="valid",
                source_provider=payload.cloud_provider,
                data_origin="live",
            )
        )

    assess_certificate_security(db, cert, set())
    db.add(
        CertificateAuditLog(
            certificate_id=cert.id,
            actor="platform-user",
            action="CERTIFICATE_REGISTERED",
            resource_affected=f"{cert.name} ({cert.common_name})",
            validation_succeeded=True,
            new_state={"cert_uid": cert.cert_uid, "cloud_provider": cert.cloud_provider},
            details=f"Registered certificate {cert.common_name} in central CLM inventory.",
            source_provider=cert.cloud_provider,
            data_origin="live",
        )
    )
    db.commit()
    evaluate_expiry_and_alerts(db)
    evaluate_policies(db)
    db.refresh(cert)
    return _to_cert_out(cert)


@router.post("/{certificate_id}/validate")
def validate_certificate(certificate_id: int, db: Session = Depends(get_db)):
    cert = db.query(Certificate).filter(Certificate.id == certificate_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Certificate not found")
    findings = assess_certificate_security(db, cert, set())
    now = datetime.now(timezone.utc)
    cert.last_validated_at = now
    cert.last_scanned_at = now
    db.add(
        CertificateAuditLog(
            certificate_id=cert.id,
            actor="secops-operator",
            action="CERTIFICATE_VALIDATED",
            resource_affected=f"{cert.name} ({cert.common_name})",
            validation_succeeded=(len(findings) == 0),
            new_state={"security_score": cert.security_score, "findings": len(findings)},
            details=f"Executed validation & cryptographic security checks; score={cert.security_score}, open_findings={len(findings)}.",
            source_provider=cert.cloud_provider,
        )
    )
    db.commit()
    evaluate_expiry_and_alerts(db)
    evaluate_policies(db)
    return {"status": "validated", "security_score": cert.security_score, "findings_count": len(findings)}
