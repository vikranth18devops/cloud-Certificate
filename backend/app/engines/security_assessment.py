"""Security Assessment Engine covering all 13 certificate security checks."""

from collections import Counter
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.models import (
    Certificate,
    CertificateDeployment,
    CertificateSecurityFinding,
)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def assess_certificate_security(db: Session, cert: Certificate, duplicate_cns: set[str]) -> list[CertificateSecurityFinding]:
    """Run all 13 security checks against a certificate and persist open findings."""
    now = _utcnow()
    findings_specs: list[dict] = []
    penalty = 0

    # 1. Weak key size
    if (cert.key_algorithm.upper() == "RSA" and cert.key_size < 2048) or (
        cert.key_algorithm.upper() == "ECDSA" and cert.key_size < 256
    ):
        penalty += 30
        findings_specs.append({
            "check_category": "Weak key size",
            "severity": "Critical",
            "title": f"Weak {cert.key_algorithm}-{cert.key_size} cryptographic key",
            "description": f"Certificate {cert.common_name} uses {cert.key_algorithm} {cert.key_size}-bit key, below minimum security standard (RSA >= 2048 / ECDSA >= 256).",
            "remediation": "Re-issue certificate with RSA 2048/4096-bit or ECDSA P-256/P-384 key and rotate immediately.",
        })

    # 2. Deprecated signature algorithm
    sig_upper = cert.signature_algorithm.upper()
    if "SHA1" in sig_upper or "MD5" in sig_upper:
        penalty += 30
        findings_specs.append({
            "check_category": "Signature algorithm",
            "severity": "Critical",
            "title": f"Deprecated signature algorithm ({cert.signature_algorithm})",
            "description": f"Signature algorithm {cert.signature_algorithm} is vulnerable to collision attacks and rejected by modern browsers/clients.",
            "remediation": "Re-issue using SHA256withRSA or ECDSA-SHA384.",
        })

    # 3. Self-signed certificate
    if cert.cert_type.lower() == "self-signed":
        sev = "High" if cert.environment == "Prod" else "Medium"
        penalty += 20 if cert.environment == "Prod" else 10
        findings_specs.append({
            "check_category": "Self-signed certificate",
            "severity": sev,
            "title": f"Self-signed certificate in {cert.environment}",
            "description": f"Certificate {cert.common_name} is self-signed and lacks public or enterprise PKI trust validation.",
            "remediation": "Replace with an enterprise Private CA or approved Public CA certificate.",
        })

    # 4. Expired certificate
    if cert.days_remaining <= 0 or cert.lifecycle_status == "expired":
        penalty += 40
        findings_specs.append({
            "check_category": "Expired certificate",
            "severity": "Critical",
            "title": f"Certificate expired ({abs(cert.days_remaining)} days ago)",
            "description": f"Certificate {cert.common_name} passed its validity date on {cert.valid_until.strftime('%Y-%m-%d')}, causing TLS outage or trust errors.",
            "remediation": "Execute emergency renewal workflow and verify endpoint deployment.",
        })

    # 5. Domain mismatch
    if cert.hostname_mismatch:
        penalty += 25
        findings_specs.append({
            "check_category": "Domain mismatch",
            "severity": "High",
            "title": "Endpoint hostname mismatch detected",
            "description": f"Live TLS endpoint served {cert.common_name}, which does not match expected SAN/hostname configuration.",
            "remediation": "Update SAN entries or redeploy the matching certificate to the target load balancer/ingress.",
        })

    # 6. SAN validation
    if not cert.sans or len(cert.sans) == 0:
        penalty += 10
        findings_specs.append({
            "check_category": "SAN validation",
            "severity": "Medium",
            "title": "Missing Subject Alternative Name (SAN) extension",
            "description": "RFC 2818 and modern TLS clients require SAN entries rather than relying solely on Common Name.",
            "remediation": "Re-issue certificate with explicit DNS SAN entries.",
        })

    # 7. Certificate chain
    if cert.invalid_chain:
        penalty += 25
        findings_specs.append({
            "check_category": "Certificate chain",
            "severity": "High",
            "title": "Incomplete or untrusted intermediate certificate chain",
            "description": f"TLS chain validation failed for {cert.common_name}; missing intermediate CA bundle on deployment target.",
            "remediation": "Bundle intermediate CA certificates in full-chain order and re-verify endpoint handshake.",
        })

    # 8. Revocation
    if cert.revocation_status == "revoked" or cert.lifecycle_status == "revoked":
        penalty += 40
        findings_specs.append({
            "check_category": "Revocation",
            "severity": "Critical",
            "title": "Certificate revoked by issuing CA (OCSP/CRL)",
            "description": f"Serial {cert.serial_number} appears on CA CRL/OCSP revocation list.",
            "remediation": "Immediately rotate key pair, issue replacement certificate, and purge revoked cert from all targets.",
        })

    # 9. Wildcard usage
    if cert.is_wildcard:
        sev = "Medium" if cert.environment == "Prod" else "Low"
        penalty += 8 if cert.environment == "Prod" else 3
        findings_specs.append({
            "check_category": "Wildcard usage",
            "severity": sev,
            "title": f"Wildcard scope exposure ({cert.common_name})",
            "description": "Wildcard certificate increases blast radius if private key is compromised across multiple subdomains.",
            "remediation": "Prefer dedicated single-service or scoped multi-SAN certificates for Tier-1 production workloads.",
        })

    # 10. Duplicate certificates
    if cert.common_name in duplicate_cns:
        penalty += 5
        findings_specs.append({
            "check_category": "Duplicate certificates",
            "severity": "Low",
            "title": f"Duplicate active certificate for {cert.common_name}",
            "description": "Multiple active certificates cover the same Common Name across cloud providers or regions, increasing management overhead and CA cost.",
            "remediation": "Consolidate deployments onto a single centrally managed certificate where architecture permits.",
        })

    # 11. Private key security
    if not cert.private_key_protected:
        penalty += 25
        findings_specs.append({
            "check_category": "Private key security",
            "severity": "High",
            "title": "Private key stored outside managed HSM/vault",
            "description": f"Key reference '{cert.private_key_storage_ref}' resides on host filesystem without HSM/Key Vault backing.",
            "remediation": "Migrate certificate key storage into Azure Key Vault HSM, AWS ACM/KMS, or GCP KMS.",
        })

    # 12. Unused certificates
    deployment_count = (
        db.query(CertificateDeployment)
        .filter(CertificateDeployment.certificate_id == cert.id)
        .count()
    )
    if deployment_count == 0 and cert.lifecycle_status == "active":
        penalty += 5
        findings_specs.append({
            "check_category": "Unused certificates",
            "severity": "Low",
            "title": "Unused certificate with zero active deployments",
            "description": "Certificate is provisioned and active in store but not bound to any discovered load balancer, gateway, ingress, or VM.",
            "remediation": "Confirm decommissioning status and revoke/archive if no longer needed.",
        })

    # 13. Orphan certificates
    if cert.owner_id is None:
        penalty += 12
        findings_specs.append({
            "check_category": "Orphan certificates",
            "severity": "Medium",
            "title": "Orphan certificate without assigned technical owner",
            "description": "No team or technical owner is mapped, creating escalation risk prior to expiry.",
            "remediation": "Assign business and technical owner plus target application mapping.",
        })

    # Update certificate summary fields
    score = max(5, 100 - penalty)
    cert.security_score = score
    cert.weak_algorithm = any(
        f["check_category"] in ("Weak key size", "Signature algorithm") for f in findings_specs
    )
    severities = {f["severity"] for f in findings_specs}
    if "Critical" in severities:
        cert.risk_level = "Critical"
    elif "High" in severities:
        cert.risk_level = "High"
    elif "Medium" in severities:
        cert.risk_level = "Medium"
    else:
        cert.risk_level = "Low"
    cert.last_validated_at = now

    # Replace existing open findings for idempotency
    db.query(CertificateSecurityFinding).filter(
        CertificateSecurityFinding.certificate_id == cert.id,
        CertificateSecurityFinding.status == "open",
    ).delete()

    created: list[CertificateSecurityFinding] = []
    for spec in findings_specs:
        finding = CertificateSecurityFinding(
            certificate_id=cert.id,
            check_category=spec["check_category"],
            severity=spec["severity"],
            title=spec["title"],
            description=spec["description"],
            remediation=spec["remediation"],
            status="open",
            detected_at=now,
            source_provider=cert.cloud_provider,
            collection_timestamp=now,
            event_timestamp=now,
            data_origin=cert.data_origin,
        )
        db.add(finding)
        created.append(finding)

    return created


def run_full_security_assessment(db: Session) -> dict:
    """Assess all certificates in inventory and return aggregate summary."""
    certs = db.query(Certificate).all()
    cn_counts = Counter(
        c.common_name for c in certs if c.lifecycle_status in ("active", "renewed")
    )
    duplicate_cns = {cn for cn, count in cn_counts.items() if count > 1}

    total_findings = 0
    for cert in certs:
        created = assess_certificate_security(db, cert, duplicate_cns)
        total_findings += len(created)

    db.commit()
    return {"certificates_assessed": len(certs), "open_findings": total_findings}
