"""Governance & Compliance Policy Engine (Section 10)."""

from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.engines.data_scope import apply_origin_filter
from app.models import Certificate, CertificateIssuer, CertificatePolicy


def evaluate_policies(db: Session) -> list[CertificatePolicy]:
    """Evaluate all configured governance policies against active-scope certificate inventory."""
    policies = db.query(CertificatePolicy).all()
    certs = apply_origin_filter(db.query(Certificate), Certificate, db).all()
    approved_issuers = {
        i.name for i in db.query(CertificateIssuer).filter(CertificateIssuer.is_approved.is_(True)).all()
    }
    total = len(certs)
    now = datetime.now(timezone.utc)

    for policy in policies:
        if total == 0:
            policy.violation_count = 0
            policy.compliance_rate = 100.0
            policy.event_timestamp = now
            continue
        violations = 0
        code = policy.policy_code
        if code == "POL-OWN-001":
            violations = sum(1 for c in certs if c.owner_id is None)
        elif code == "POL-CA-002":
            violations = sum(
                1 for c in certs if c.environment == "Prod" and c.ca_name not in approved_issuers
            )
        elif code == "POL-SS-003":
            violations = sum(
                1 for c in certs if c.cert_type.lower() == "self-signed" and c.environment in ("Prod", "UAT")
            )
        elif code == "POL-CRY-004":
            violations = sum(
                1
                for c in certs
                if c.weak_algorithm
                or (c.key_algorithm == "RSA" and c.key_size < 2048)
                or "SHA1" in c.signature_algorithm.upper()
            )
        elif code == "POL-KEY-005":
            violations = sum(1 for c in certs if not c.private_key_protected)
        elif code == "POL-REN-006":
            threshold = int(policy.rule_config.get("min_renewal_lead_days", 30))
            violations = sum(
                1
                for c in certs
                if 0 < c.days_remaining <= threshold and c.renewal_status in ("idle", "failed")
            )
        elif code == "POL-PRD-007":
            violations = sum(
                1 for c in certs if c.environment == "Prod" and c.lifecycle_status == "expired"
            )
        elif code == "POL-LIFE-008":
            max_days = int(policy.rule_config.get("max_lifetime_days", 398))
            violations = sum(
                1 for c in certs if (c.valid_until - c.valid_from).days > max_days
            )

        policy.violation_count = violations
        policy.compliance_rate = round(((total - violations) / total) * 100.0, 1)
        policy.event_timestamp = now

    db.commit()
    return policies
