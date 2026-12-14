"""Automated Certificate Expiry Monitoring & Alerting Engine (Section 5)."""

from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.models import Certificate, CertificateAlert, CertificateDeployment

DEFAULT_EXPIRY_THRESHOLDS = [
    (0, "Critical", "Incident notification", ["Email", "Teams", "Slack"]),
    (3, "Critical", "Escalate to management", ["Email", "Teams", "Slack"]),
    (7, "Critical", "Notify SRE and security", ["Email", "Teams", "Slack"]),
    (15, "High", "Escalate to application owner", ["Email", "Teams"]),
    (30, "Medium", "Create renewal task", ["Email", "Slack"]),
    (60, "Low", "Renewal reminder", ["Email"]),
    (90, "Informational", "Notify owner", ["Email"]),
]


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def evaluate_expiry_and_alerts(db: Session) -> dict:
    """Evaluate expiry thresholds and additional alert conditions across all certificates."""
    now = _utcnow()
    certs = db.query(Certificate).all()

    # Refresh days_remaining and lifecycle status
    for cert in certs:
        valid_until = cert.valid_until
        if valid_until.tzinfo is None:
            valid_until = valid_until.replace(tzinfo=timezone.utc)
        delta_days = (valid_until - now).days
        cert.days_remaining = delta_days
        if delta_days <= 0 and cert.lifecycle_status not in ("revoked",):
            cert.lifecycle_status = "expired"

    # Keep acknowledged/resolved user actions intact; refresh system-generated open alerts
    existing_open = {
        (a.certificate_id, a.alert_type): a
        for a in db.query(CertificateAlert)
        .filter(CertificateAlert.status == "open")
        .all()
    }

    created_count = 0

    def ensure_alert(
        cert: Certificate,
        alert_type: str,
        severity: str,
        title: str,
        message: str,
        action: str,
        channels: list[str],
        threshold_days: int | None = None,
    ) -> None:
        nonlocal created_count
        key = (cert.id, alert_type)
        if key in existing_open:
            existing = existing_open[key]
            existing.severity = severity
            existing.title = title
            existing.message = message
            existing.recommended_action = action
            existing.threshold_days = threshold_days
            existing.channels_notified = channels
            return
        alert = CertificateAlert(
            certificate_id=cert.id,
            alert_type=alert_type,
            threshold_days=threshold_days,
            severity=severity,
            title=title,
            message=message,
            recommended_action=action,
            status="open",
            channels_notified=channels,
            triggered_at=now,
            source_provider=cert.cloud_provider,
            collection_timestamp=now,
            event_timestamp=now,
            data_origin=cert.data_origin,
        )
        db.add(alert)
        created_count += 1

    for cert in certs:
        d = cert.days_remaining
        # 1. Configurable expiry threshold matrix
        if d <= 0:
            ensure_alert(
                cert,
                "expiry_expired",
                "Critical",
                f"EXPIRED: {cert.common_name}",
                f"Certificate {cert.name} ({cert.common_name}) expired {abs(d)} day(s) ago in {cert.cloud_provider} ({cert.environment}).",
                "Incident notification — execute emergency renewal immediately",
                ["Email", "Teams", "Slack"],
                0,
            )
        else:
            for threshold, severity, action, channels in DEFAULT_EXPIRY_THRESHOLDS[1:]:
                if d <= threshold:
                    ensure_alert(
                        cert,
                        "expiry_threshold",
                        severity,
                        f"Expiring in {d} day(s): {cert.common_name}",
                        f"Certificate {cert.name} breaches the {threshold}-day validity threshold ({d} days left) on {cert.cloud_provider}.",
                        action,
                        channels,
                        threshold,
                    )
                    break

        # 2. Additional operational alerts
        if cert.revocation_status == "revoked" or cert.lifecycle_status == "revoked":
            ensure_alert(
                cert,
                "certificate_revoked",
                "Critical",
                f"Certificate Revoked: {cert.common_name}",
                f"Certificate {cert.serial_number} was revoked by {cert.ca_name}.",
                "Rotate key pair and deploy replacement certificate",
                ["Email", "Teams", "Slack"],
            )

        if cert.invalid_chain:
            ensure_alert(
                cert,
                "chain_invalid",
                "High",
                f"Invalid Trust Chain: {cert.common_name}",
                f"Intermediate chain validation failed on {cert.cloud_provider} deployment.",
                "Upload full intermediate CA bundle and re-verify",
                ["Email", "Teams"],
            )

        if cert.hostname_mismatch:
            ensure_alert(
                cert,
                "hostname_mismatch",
                "High",
                f"Hostname Mismatch: {cert.common_name}",
                f"Endpoint SAN validation detected hostname mismatch for {cert.common_name}.",
                "Align SAN list with endpoint DNS name",
                ["Email", "Slack"],
            )

        if cert.renewal_status == "failed":
            ensure_alert(
                cert,
                "renewal_failed",
                "High",
                f"Renewal Failed: {cert.common_name}",
                f"Automated renewal workflow failed for {cert.name}; manual intervention required.",
                "Inspect renewal failure reason and retry or rollback",
                ["Email", "Teams", "Slack"],
            )

        if not cert.auto_renewal_enabled and cert.environment == "Prod" and d <= 45:
            ensure_alert(
                cert,
                "auto_renewal_disabled",
                "Medium",
                f"Auto-Renewal Disabled on Prod Cert: {cert.common_name}",
                f"Production certificate {cert.name} expires in {d} days and has auto-renewal disabled.",
                "Enable ACME/CA auto-renewal or initiate manual workflow",
                ["Email", "Slack"],
            )

        bad_deps = (
            db.query(CertificateDeployment)
            .filter(
                CertificateDeployment.certificate_id == cert.id,
                CertificateDeployment.deployment_status.in_(["mismatch", "missing"]),
            )
            .all()
        )
        for dep in bad_deps:
            if dep.deployment_status == "missing":
                ensure_alert(
                    cert,
                    "not_found_at_endpoint",
                    "High",
                    f"Cert Missing at Endpoint: {dep.resource_name}",
                    f"Expected certificate {cert.common_name} was not served at {dep.endpoint_url or dep.resource_name}.",
                    "Verify ingress/load balancer binding and re-deploy",
                    ["Email", "Teams"],
                )
            elif dep.deployment_status == "mismatch":
                ensure_alert(
                    cert,
                    "deployed_incorrectly",
                    "High",
                    f"Deployment Thumbprint Mismatch: {dep.resource_name}",
                    f"{dep.resource_name} is serving an unexpected thumbprint ({dep.served_thumbprint}).",
                    "Trigger deployment sync and endpoint verification",
                    ["Email", "Teams"],
                )

    db.commit()
    open_count = db.query(CertificateAlert).filter(CertificateAlert.status == "open").count()
    return {"evaluated_certificates": len(certs), "new_alerts": created_count, "open_alerts": open_count}
