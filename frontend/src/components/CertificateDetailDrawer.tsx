import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  Grid2 as Grid,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import LockIcon from "@mui/icons-material/Lock";
import { clmApi } from "../api";
import { CertificateDetail } from "../types";
import { providerColor, severityColor } from "../theme";

interface Props {
  certificateId: number | null;
  onClose: () => void;
  onRefresh: () => void;
}

export const CertificateDetailDrawer: React.FC<Props> = ({
  certificateId,
  onClose,
  onRefresh,
}) => {
  const [cert, setCert] = useState<CertificateDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!certificateId) return;
    setLoading(true);
    try {
      const data = await clmApi.getCertificateDetail(certificateId);
      setCert(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setActionMsg(null);
    if (certificateId) load();
    else setCert(null);
  }, [certificateId]);

  const handleValidate = async () => {
    if (!cert) return;
    setBusy(true);
    try {
      const res = await clmApi.validateCertificate(cert.id);
      setActionMsg(`Validation complete — Security score: ${res.security_score}/100 (${res.findings_count} open findings)`);
      await load();
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleInitiateRenewal = async () => {
    if (!cert) return;
    setBusy(true);
    try {
      const wf = await clmApi.initiateRenewal({
        certificate_id: cert.id,
        requires_human_approval: true,
        notes: `Initiated from Certificate Inspector for ${cert.common_name}`,
      });
      setActionMsg(`Renewal workflow ${wf.workflow_uid} created (stage: ${wf.stage}). Go to Renewal Automation tab to approve.`);
      await load();
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const row = (label: string, value: React.ReactNode) => (
    <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.7, borderBottom: "1px solid rgba(148,163,184,0.08)", gap: 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 500, textAlign: "right", wordBreak: "break-all" }}>
        {value}
      </Typography>
    </Box>
  );

  return (
    <Drawer
      anchor="right"
      open={Boolean(certificateId)}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: "100%", md: 720 }, bgcolor: "background.default", p: 3 } }}
    >
      {loading && !cert ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
          <CircularProgress />
        </Box>
      ) : cert ? (
        <Stack spacing={2.5}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <Chip
                  size="small"
                  label={cert.cloud_provider}
                  sx={{ bgcolor: providerColor(cert.cloud_provider), color: "#fff" }}
                />
                <Chip size="small" label={cert.environment} variant="outlined" />
                <Chip
                  size="small"
                  label={cert.lifecycle_status.toUpperCase()}
                  color={cert.lifecycle_status === "expired" || cert.lifecycle_status === "revoked" ? "error" : "success"}
                />
                <Chip size="small" label={`Risk: ${cert.risk_level}`} color={severityColor(cert.risk_level)} />
                {cert.is_shadow && <Chip size="small" label="Shadow Cert" color="warning" />}
              </Stack>
              <Typography variant="h5">{cert.common_name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {cert.name} · {cert.cert_uid}
              </Typography>
            </Box>
            <IconButton onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Box>

          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<VerifiedUserIcon />}
              onClick={handleValidate}
              disabled={busy}
            >
              Validate & Scan Now
            </Button>
            <Button
              variant="contained"
              startIcon={<AutorenewIcon />}
              onClick={handleInitiateRenewal}
              disabled={busy}
            >
              Initiate Renewal Workflow
            </Button>
          </Stack>

          {actionMsg && <Alert severity="info">{actionMsg}</Alert>}

          <Paper sx={{ p: 2, bgcolor: "rgba(56, 189, 248, 0.05)" }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <LockIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" color="primary">
                Private Key Isolation (Zero-Key Storage Architecture)
              </Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Key material remains inside provider-managed vault/HSM. Reference:{" "}
              <code style={{ color: "#38bdf8" }}>{cert.private_key_storage_ref}</code>
            </Typography>
          </Paper>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
                  Identification & Cryptography
                </Typography>
                {row("Certificate ID", cert.cert_uid)}
                {row("Serial Number", <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "0.76rem" }}>{cert.serial_number}</span>)}
                {row("SHA-256 Thumbprint", <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "0.72rem" }}>{cert.thumbprint.slice(0, 35)}...</span>)}
                {row("Certificate Type", cert.cert_type)}
                {row("Key / Signature", `${cert.key_algorithm}-${cert.key_size} / ${cert.signature_algorithm}`)}
                {row("Security Score", `${cert.security_score} / 100`)}
                {row("Revocation (OCSP/CRL)", cert.revocation_status.toUpperCase())}
                {row("CT Log", cert.ct_logged ? cert.ct_log_reference || "Logged" : "Not Logged (Internal/Private)")}
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
                  Validity, Location & Ownership
                </Typography>
                {row("Issuer / CA", `${cert.ca_name} (${cert.issuer_organization})`)}
                {row("Valid From", new Date(cert.valid_from).toLocaleDateString())}
                {row("Valid Until", new Date(cert.valid_until).toLocaleDateString())}
                {row(
                  "Days Remaining",
                  <span style={{ color: cert.days_remaining <= 7 ? "#ef4444" : cert.days_remaining <= 30 ? "#f59e0b" : "#22c55e", fontWeight: 700 }}>
                    {cert.days_remaining} days
                  </span>
                )}
                {row("Account / Tenant", `${cert.subscription_or_account || "N/A"} (${cert.region})`)}
                {row("Application", cert.application ? `${cert.application.name} (${cert.application.criticality})` : "Unmapped")}
                {row("Owner Team", cert.owner ? `${cert.owner.team_name} (${cert.owner.technical_owner})` : "Orphan (No Owner)")}
                {row("Auto-Renewal", cert.auto_renewal_enabled ? `Enabled (${cert.renewal_status})` : `Disabled (${cert.renewal_status})`)}
              </Paper>
            </Grid>
          </Grid>

          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
              Subject Alternative Names (SANs) & Discovery Metadata
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
              {(cert.sans.length ? cert.sans : [cert.common_name]).map((s) => (
                <Chip key={s} label={s} size="small" variant="outlined" />
              ))}
            </Stack>
            <Divider sx={{ my: 1 }} />
            <Typography variant="caption" color="text.secondary" display="block">
              Discovery Source: {cert.discovery_source} · Last Scanned: {new Date(cert.last_scanned_at).toLocaleString()} · Last Validated: {new Date(cert.last_validated_at).toLocaleString()}
            </Typography>
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
              Deployed Infrastructure Targets ({cert.deployments.length})
            </Typography>
            {cert.deployments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No active deployment bindings discovered (unused certificate).
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Service</TableCell>
                    <TableCell>Resource</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Endpoint</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cert.deployments.map((dep) => (
                    <TableRow key={dep.id}>
                      <TableCell>{dep.service_type}</TableCell>
                      <TableCell>{dep.resource_name}</TableCell>
                      <TableCell>{dep.component_role}</TableCell>
                      <TableCell>{dep.endpoint_url || "Internal Store"}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={dep.deployment_status}
                          color={dep.deployment_status === "verified" ? "success" : "error"}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>

          {cert.security_findings.length > 0 && (
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="error" sx={{ mb: 1 }}>
                Open Security Findings ({cert.security_findings.length})
              </Typography>
              <Stack spacing={1}>
                {cert.security_findings.map((f) => (
                  <Alert key={f.id} severity={f.severity === "Critical" || f.severity === "High" ? "error" : "warning"}>
                    <strong>[{f.check_category}] {f.title}</strong> — {f.remediation}
                  </Alert>
                ))}
              </Stack>
            </Paper>
          )}
        </Stack>
      ) : null}
    </Drawer>
  );
};
