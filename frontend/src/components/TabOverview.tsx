import React, { useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Grid2 as Grid,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ShieldIcon from "@mui/icons-material/Shield";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import VerifiedIcon from "@mui/icons-material/Verified";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import CloudSyncIcon from "@mui/icons-material/CloudSync";
import SecurityIcon from "@mui/icons-material/Security";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import HubIcon from "@mui/icons-material/Hub";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import GavelIcon from "@mui/icons-material/Gavel";
import KeyIcon from "@mui/icons-material/Key";
import { clmApi } from "../api";
import {
  ApplicationMapping,
  Certificate,
  GovernancePolicy,
  Issuer,
  OverviewResponse,
  SecurityFinding,
} from "../types";
import { providerColor, severityColor } from "../theme";

interface Props {
  data: OverviewResponse;
  certificates: Certificate[];
  applications: ApplicationMapping[];
  issuers: Issuer[];
  policies: GovernancePolicy[];
  findings: SecurityFinding[];
  onSelectCert: (id: number) => void;
  onNavigateTab: (tab: number) => void;
  onRefresh: () => void;
}

const RingGauge: React.FC<{ value: number; label: string; color: string; bgTrack: string }> = ({
  value,
  label,
  color,
  bgTrack,
}) => {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(Math.max(value, 0), 100) / 100) * circumference;

  return (
    <Stack alignItems="center" spacing={0.8}>
      <Box sx={{ position: "relative", width: 84, height: 84 }}>
        <svg width="84" height="84" viewBox="0 0 84 84">
          <circle cx="42" cy="42" r={radius} fill="none" stroke={bgTrack} strokeWidth="8" />
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 42 42)"
            style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
          />
        </svg>
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography
            variant="subtitle1"
            fontWeight={800}
            sx={{ color, fontVariantNumeric: "tabular-nums" }}
          >
            {Math.round(value)}%
          </Typography>
        </Box>
      </Box>
      <Typography variant="caption" fontWeight={700} color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
};

export const TabOverview: React.FC<Props> = ({
  data,
  certificates,
  applications,
  issuers,
  policies,
  findings,
  onSelectCert,
  onNavigateTab,
  onRefresh,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";
  const [quickBusy, setQuickBusy] = useState<string | null>(null);

  const runQuickAction = async (key: string, fn: () => Promise<unknown>) => {
    setQuickBusy(key);
    try {
      await fn();
      onRefresh();
    } finally {
      setQuickBusy(null);
    }
  };

  const upcomingCerts = useMemo(
    () =>
      [...certificates]
        .sort((a, b) => a.days_remaining - b.days_remaining)
        .slice(0, 6),
    [certificates]
  );

  const cryptoBreakdown = useMemo(() => {
    const total = Math.max(certificates.length, 1);
    const ecdsa = certificates.filter((c) => c.key_algorithm.toUpperCase() === "ECDSA").length;
    const rsaStrong = certificates.filter(
      (c) => c.key_algorithm.toUpperCase() === "RSA" && c.key_size >= 2048
    ).length;
    const weak = certificates.filter((c) => c.weak_algorithm || (c.key_algorithm === "RSA" && c.key_size < 2048)).length;
    const autoRenew = certificates.filter((c) => c.auto_renewal_enabled).length;
    const ctLogged = certificates.filter((c) => c.ct_logged).length;
    const hsmProtected = certificates.filter((c) => c.private_key_protected).length;
    return {
      total: certificates.length,
      ecdsaPct: Math.round((ecdsa / total) * 100),
      ecdsa,
      rsaStrongPct: Math.round((rsaStrong / total) * 100),
      rsaStrong,
      weak,
      autoRenewPct: Math.round((autoRenew / total) * 100),
      autoRenew,
      ctLoggedPct: Math.round((ctLogged / total) * 100),
      hsmProtectedPct: Math.round((hsmProtected / total) * 100),
    };
  }, [certificates]);

  const totalCaSpend = useMemo(
    () => issuers.reduce((acc, i) => acc + i.annual_cost_usd, 0),
    [issuers]
  );

  const kpis = [
    {
      label: "Total Certificates",
      value: data.total_certificates,
      pill: `${data.active_certificates} active`,
      sub: "Cloud & host inventory",
      color: "#5d87ff",
      well: isLight ? "#ecf2ff" : "rgba(93,135,255,0.18)",
      icon: <ShieldIcon fontSize="small" />,
      tab: 1,
    },
    {
      label: "Expiring ≤ 30d",
      value: data.expiring_in_30_days,
      pill: `${data.expiring_in_7_days} ≤ 7d`,
      sub: "Upcoming renewals",
      color: "#ffae1f",
      well: isLight ? "#fef5e5" : "rgba(255,174,31,0.18)",
      icon: <WarningAmberIcon fontSize="small" />,
      tab: 2,
    },
    {
      label: "Expired / Revoked",
      value: data.expired_certificates + data.revoked_certificates,
      pill: `${data.expired_certificates} exp`,
      sub: `${data.revoked_certificates} revoked by CA`,
      color: "#fa896b",
      well: isLight ? "#fdede8" : "rgba(250,137,107,0.18)",
      icon: <ErrorOutlineIcon fontSize="small" />,
      tab: 2,
    },
    {
      label: "Renewal SLA",
      value: `${data.renewal_success_rate}%`,
      pill: "Verified",
      sub: "Zero-downtime TLS",
      color: "#13deb9",
      well: isLight ? "#e6fffa" : "rgba(19,222,185,0.18)",
      icon: <AutorenewIcon fontSize="small" />,
      tab: 6,
    },
    {
      label: "Security Score",
      value: `${data.average_security_score}`,
      pill: `${data.compliance_score}% policy`,
      sub: "13-point crypto check",
      color: "#49beff",
      well: isLight ? "#e8f7ff" : "rgba(73,190,255,0.18)",
      icon: <VerifiedIcon fontSize="small" />,
      tab: 3,
    },
    {
      label: "Shadow & Orphan",
      value: data.shadow_certificates + data.orphan_certificates,
      pill: `${data.orphan_certificates} unowned`,
      sub: `${data.shadow_certificates} unmanaged edge`,
      color: "#7c3aed",
      well: isLight ? "#f3e8ff" : "rgba(124,58,237,0.18)",
      icon: <VisibilityOffIcon fontSize="small" />,
      tab: 3,
    },
  ];

  const maxBucket = Math.max(...data.expiry_buckets.map((b) => b.count), 1);

  return (
    <Stack spacing={3}>
      {/* TailwindAdmin React Welcome Banner + Quick Operations */}
      <Paper
        className="clm-bento-pop"
        sx={{
          p: { xs: 2.2, sm: 2.8 },
          background: isLight
            ? "linear-gradient(135deg, #ecf2ff 0%, #f8fafc 52%, #e8f7ff 100%)"
            : "linear-gradient(135deg, #17213b 0%, #111827 55%, #112233 100%)",
          borderColor: isLight ? "#dbe4ff" : "rgba(93,135,255,0.22)",
        }}
      >
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", lg: "center" }}
          spacing={2.5}
        >
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.8 }}>
              <Box className="clm-pulse-dot" sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#10b981" }} />
              <Typography variant="subtitle2" color="primary.main">
                Certificate Care Pulse · Live Telemetry
              </Typography>
            </Stack>
            <Typography variant="h5" sx={{ mb: 0.5 }}>
              Keep Every Multi-Cloud Certificate Healthy & Auto-Renewed
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Unified discovery across Azure, AWS, GCP, Kubernetes, VMs & external endpoints — tracking {applications.length} business apps, {issuers.length} CAs, and {policies.filter((p) => p.enabled).length} active compliance rules.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.1} flexWrap="wrap" useFlexGap>
            <Button
              size="small"
              variant="outlined"
              color="secondary"
              startIcon={<CloudSyncIcon />}
              disabled={quickBusy !== null}
              onClick={() => runQuickAction("sync", () => clmApi.syncDiscovery({}))}
              sx={{ bgcolor: isLight ? "#ffffff" : "transparent" }}
            >
              {quickBusy === "sync" ? "Syncing..." : "Sync Discovery"}
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<SecurityIcon />}
              disabled={quickBusy !== null}
              onClick={() => runQuickAction("sec", () => clmApi.runSecurityAssess())}
              sx={{ bgcolor: isLight ? "#ffffff" : "transparent" }}
            >
              {quickBusy === "sec" ? "Assessing..." : "Security Scan"}
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="warning"
              startIcon={<NotificationsActiveIcon />}
              disabled={quickBusy !== null}
              onClick={() => runQuickAction("exp", () => clmApi.evaluateAlerts())}
              sx={{ bgcolor: isLight ? "#ffffff" : "transparent" }}
            >
              {quickBusy === "exp" ? "Evaluating..." : "Check Expiry"}
            </Button>
            <Button
              size="small"
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => onNavigateTab(6)}
            >
              Renewal Queue
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* Staggered Bento KPI Tiles */}
      <Grid container spacing={2.2}>
        {kpis.map((k, idx) => (
          <Grid key={k.label} size={{ xs: 12, sm: 6, md: 4, lg: 2 }}>
            <Paper
              onClick={() => onNavigateTab(k.tab)}
              sx={{
                p: 2.3,
                cursor: "pointer",
                height: "100%",
                animation: `bentoPopIn 0.42s cubic-bezier(0.34, 1.56, 0.64, 1) ${idx * 0.05}s both`,
                "&:hover": {
                  borderColor: k.color,
                  transform: "translateY(-5px) scale(1.01)",
                  boxShadow: isLight
                    ? `0 16px 32px -10px ${k.color}33`
                    : "0 14px 30px rgba(0,0,0,0.5)",
                },
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.8 }}>
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: "50%",
                    bgcolor: k.well,
                    color: k.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {k.icon}
                </Box>
                <Chip
                  size="small"
                  label={k.pill}
                  sx={{
                    height: 22,
                    fontSize: "0.69rem",
                    bgcolor: k.well,
                    color: k.color,
                    fontWeight: 700,
                  }}
                />
              </Stack>
              <Typography variant="h4" sx={{ fontVariantNumeric: "tabular-nums", mb: 0.4 }}>
                {k.value}
              </Typography>
              <Typography variant="body2" fontWeight={700} sx={{ mb: 0.2 }}>
                {k.label}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {k.sub}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Row 2: Health Rings + Expiry Horizon */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper
            className="clm-bento-pop"
            sx={{ p: 2.6, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}
          >
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="h6">Certificate Health Rings</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Real-time cryptographic, policy & SLA scores
                  </Typography>
                </Box>
                <Chip size="small" label="Live" color="success" />
              </Stack>

              <Box
                sx={{
                  p: 2,
                  mb: 2.5,
                  borderRadius: 4,
                  bgcolor: "background.default",
                  display: "flex",
                  justifyContent: "space-around",
                }}
              >
                <RingGauge
                  value={data.average_security_score}
                  label="Security"
                  color="#5d87ff"
                  bgTrack={isLight ? "#ecf2ff" : "rgba(93,135,255,0.2)"}
                />
                <RingGauge
                  value={data.compliance_score}
                  label="Compliance"
                  color="#13deb9"
                  bgTrack={isLight ? "#e6fffa" : "rgba(19,222,185,0.2)"}
                />
                <RingGauge
                  value={data.renewal_success_rate}
                  label="Renewal SLA"
                  color="#49beff"
                  bgTrack={isLight ? "#e8f7ff" : "rgba(73,190,255,0.2)"}
                />
              </Box>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.4 }}>
                Cloud & Infrastructure Mix
              </Typography>
              <Stack spacing={1.5}>
                {data.provider_distribution.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No certificates in active scope.
                  </Typography>
                ) : (
                  data.provider_distribution.map((p) => {
                    const pct = Math.round((p.count / Math.max(data.total_certificates, 1)) * 100);
                    return (
                      <Box key={p.provider}>
                        <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.4 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Box
                              sx={{
                                width: 10,
                                height: 10,
                                borderRadius: "50%",
                                bgcolor: providerColor(p.provider),
                              }}
                            />
                            <Typography variant="body2" fontWeight={600}>
                              {p.provider}
                            </Typography>
                          </Stack>
                          <Typography variant="body2" color="text.secondary" fontWeight={600}>
                            {p.count} ({pct}%)
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            height: 9,
                            borderRadius: 9999,
                            bgcolor: isLight ? "#f3efe7" : "rgba(255,255,255,0.08)",
                            "& .MuiLinearProgress-bar": {
                              bgcolor: providerColor(p.provider),
                              borderRadius: 9999,
                              transition: "transform 0.7s ease",
                            },
                          }}
                        />
                      </Box>
                    );
                  })
                )}
              </Stack>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Paper
            className="clm-bento-pop"
            sx={{ p: 2.6, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}
          >
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="h6">Expiry Horizon Overview</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Smooth validity distribution across all discovery channels
                  </Typography>
                </Box>
                <Button size="small" onClick={() => onNavigateTab(2)} endIcon={<ArrowForwardIcon />}>
                  Open Schedule
                </Button>
              </Stack>

              <Box
                sx={{
                  display: "flex",
                  alignItems: "flex-end",
                  gap: 2,
                  height: 220,
                  pt: 2,
                  px: 1,
                  borderRadius: 4,
                  bgcolor: "background.default",
                  pb: 1.5,
                }}
              >
                {data.expiry_buckets.map((b, idx) => {
                  const heightPct = Math.max((b.count / maxBucket) * 145, 14);
                  const barColor =
                    b.bucket === "Expired" || b.bucket === "0-7d"
                      ? "#fa896b"
                      : b.bucket === "8-15d" || b.bucket === "16-30d"
                      ? "#ffae1f"
                      : b.bucket === "31-60d" || b.bucket === "61-90d"
                      ? "#5d87ff"
                      : "#13deb9";
                  return (
                    <Box
                      key={b.bucket}
                      sx={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        height: "100%",
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight={800}
                        sx={{ mb: 0.7, color: barColor, fontVariantNumeric: "tabular-nums" }}
                      >
                        {b.count}
                      </Typography>
                      <Box
                        className="clm-bar-grow"
                        style={{ animationDelay: `${idx * 0.06}s` }}
                        sx={{
                          width: "100%",
                          maxWidth: 36,
                          height: heightPct,
                          background: `linear-gradient(180deg, ${barColor} 0%, ${barColor}cc 100%)`,
                          borderRadius: 9999,
                          boxShadow: `0 6px 16px ${barColor}33`,
                        }}
                      />
                      <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mt: 1 }}>
                        {b.bucket}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            <Box sx={{ mt: 2.5, pt: 1.8, borderTop: `1px solid ${theme.palette.divider}` }}>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                Environments Monitored
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {data.environment_distribution.map((e) => (
                  <Chip
                    key={e.environment}
                    label={`${e.environment}: ${e.count}`}
                    sx={{ bgcolor: "background.default", border: `1px solid ${theme.palette.divider}` }}
                  />
                ))}
              </Stack>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Row 3: Expiring Soon Spotlight Table + Cryptographic Hygiene */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.8 }}>
              <Box>
                <Typography variant="h6">Upcoming Expirations Spotlight</Typography>
                <Typography variant="caption" color="text.secondary">
                  Nearest certificates requiring attention across clouds and hosts (click to inspect)
                </Typography>
              </Box>
              <Button size="small" onClick={() => onNavigateTab(1)} endIcon={<ArrowForwardIcon />}>
                Full Inventory
              </Button>
            </Stack>

            {upcomingCerts.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No certificates in active scope.
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Domain / Name</TableCell>
                    <TableCell>Provider</TableCell>
                    <TableCell>Env</TableCell>
                    <TableCell>Validity</TableCell>
                    <TableCell>Auto-Renew</TableCell>
                    <TableCell>Risk</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {upcomingCerts.map((c) => (
                    <TableRow
                      key={c.id}
                      hover
                      onClick={() => onSelectCert(c.id)}
                      sx={{ cursor: "pointer" }}
                    >
                      <TableCell>
                        <Typography variant="body2" fontWeight={700} color="primary.main">
                          {c.common_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {c.ca_name}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={c.cloud_provider}
                          sx={{ bgcolor: providerColor(c.cloud_provider), color: "#fff" }}
                        />
                      </TableCell>
                      <TableCell>{c.environment}</TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          sx={{
                            color:
                              c.days_remaining <= 7
                                ? "error.main"
                                : c.days_remaining <= 30
                                  ? "warning.main"
                                  : "success.main",
                          }}
                        >
                          {c.days_remaining <= 0 ? `Expired (${Math.abs(c.days_remaining)}d)` : `${c.days_remaining}d left`}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={c.auto_renewal_enabled ? "Auto" : "Manual"}
                          color={c.auto_renewal_enabled ? "success" : "default"}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={c.risk_level} color={severityColor(c.risk_level)} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <KeyIcon color="secondary" />
                <Box>
                  <Typography variant="h6">Cryptographic & Key Hygiene</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Algorithm mix, vault isolation & CT transparency coverage
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(3)} endIcon={<ArrowForwardIcon />}>
                Findings ({findings.length})
              </Button>
            </Stack>

            <Stack spacing={1.8}>
              <Box sx={{ p: 1.8, borderRadius: 3.5, bgcolor: "background.default" }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
                  <Typography variant="body2" fontWeight={600}>
                    Strong RSA (&ge;2048-bit) & ECDSA Adoption
                  </Typography>
                  <Typography variant="body2" fontWeight={700} color="secondary.main">
                    {cryptoBreakdown.rsaStrong + cryptoBreakdown.ecdsa} / {cryptoBreakdown.total}
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, cryptoBreakdown.rsaStrongPct + cryptoBreakdown.ecdsaPct)}
                  color="secondary"
                  sx={{ height: 8, borderRadius: 9999 }}
                />
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.6, display: "block" }}>
                  ECDSA: {cryptoBreakdown.ecdsa} · RSA &ge;2048: {cryptoBreakdown.rsaStrong} · Weak/Deprecated: {cryptoBreakdown.weak}
                </Typography>
              </Box>

              <Box sx={{ p: 1.8, borderRadius: 3.5, bgcolor: "background.default" }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
                  <Typography variant="body2" fontWeight={600}>
                    Vault / HSM Key Protection
                  </Typography>
                  <Typography variant="body2" fontWeight={700} color="success.main">
                    {cryptoBreakdown.hsmProtectedPct}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={cryptoBreakdown.hsmProtectedPct}
                  color="success"
                  sx={{ height: 8, borderRadius: 9999 }}
                />
              </Box>

              <Box sx={{ p: 1.8, borderRadius: 3.5, bgcolor: "background.default" }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
                  <Typography variant="body2" fontWeight={600}>
                    Auto-Renewal & CT Log Coverage
                  </Typography>
                  <Typography variant="body2" fontWeight={700} color="primary.main">
                    {cryptoBreakdown.autoRenewPct}% Auto · {cryptoBreakdown.ctLoggedPct}% CT
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={cryptoBreakdown.autoRenewPct}
                  color="primary"
                  sx={{ height: 8, borderRadius: 9999 }}
                />
              </Box>

              {findings.slice(0, 2).map((f) => (
                <Paper
                  key={f.id}
                  onClick={() => onSelectCert(f.certificate_id)}
                  sx={{
                    p: 1.3,
                    cursor: "pointer",
                    bgcolor: "background.default",
                    boxShadow: "none",
                    borderRadius: 3,
                    "&:hover": { borderColor: "primary.main" },
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={f.severity} color={severityColor(f.severity)} />
                    <Typography variant="caption" fontWeight={700} noWrap>
                      {f.title} ({f.common_name})
                    </Typography>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Row 4: Application Blast-Radius Summary + CA & Governance Snapshot */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <HubIcon color="primary" />
                <Box>
                  <Typography variant="h6">Application Impact Mapping</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Business services and dependent endpoints protected by CLM
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(5)} endIcon={<ArrowForwardIcon />}>
                Topology
              </Button>
            </Stack>

            {applications.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No mapped applications in active scope.
              </Typography>
            ) : (
              <Stack spacing={1.2}>
                {applications.slice(0, 4).map((app) => (
                  <Box
                    key={app.id}
                    onClick={() => onNavigateTab(5)}
                    sx={{
                      p: 1.5,
                      borderRadius: 3.5,
                      bgcolor: "background.default",
                      border: `1px solid ${theme.palette.divider}`,
                      cursor: "pointer",
                      transition: "transform 0.16s ease, border-color 0.16s ease",
                      "&:hover": { borderColor: "primary.main", transform: "translateX(4px)" },
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.4 }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip size="small" label={app.criticality} color={app.criticality === "Tier-1" ? "error" : "default"} />
                        <Typography variant="body2" fontWeight={700}>
                          {app.name}
                        </Typography>
                      </Stack>
                      <Chip size="small" label={`Risk: ${app.highest_risk}`} color={severityColor(app.highest_risk)} />
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {app.environment} · {app.certificates_count} cert(s) · {app.dependent_endpoints_count} dependent endpoints · {app.expiring_soon_count} expiring ≤30d
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <AccountBalanceIcon color="success" />
                <Box>
                  <Typography variant="h6">Certificate Authorities & Governance</Typography>
                  <Typography variant="caption" color="text.secondary">
                    CA spend (${totalCaSpend.toLocaleString()}/yr) & top policy compliance
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(8)} endIcon={<ArrowForwardIcon />}>
                Policies
              </Button>
            </Stack>

            <Grid container spacing={1.5} sx={{ mb: 2 }}>
              {issuers.slice(0, 4).map((iss) => (
                <Grid key={iss.id} size={{ xs: 12, sm: 6 }}>
                  <Box
                    onClick={() => onNavigateTab(7)}
                    sx={{
                      p: 1.4,
                      borderRadius: 3,
                      bgcolor: "background.default",
                      border: `1px solid ${theme.palette.divider}`,
                      cursor: "pointer",
                      "&:hover": { borderColor: "primary.main" },
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={700} noWrap>
                        {iss.name}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${iss.active_cert_count} certs`}
                        color={iss.is_approved ? "success" : "error"}
                      />
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {iss.ca_type} · {iss.annual_cost_usd > 0 ? `$${iss.annual_cost_usd.toLocaleString()}/yr` : "Included/Free"}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>

            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <GavelIcon fontSize="small" color="primary" />
              <Typography variant="subtitle2" color="text.secondary">
                Policy Violations Snapshot
              </Typography>
            </Stack>
            <Stack spacing={1}>
              {policies.filter((p) => p.enabled).slice(0, 3).map((pol) => (
                <Box key={pol.id}>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.3 }}>
                    <Typography variant="caption" fontWeight={600}>
                      {pol.policy_code} · {pol.name}
                    </Typography>
                    <Typography variant="caption" fontWeight={700} color={pol.violation_count > 0 ? "error.main" : "success.main"}>
                      {pol.compliance_rate}% ({pol.violation_count} viol.)
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={pol.compliance_rate}
                    color={pol.compliance_rate >= 90 ? "success" : "warning"}
                    sx={{ height: 6, borderRadius: 9999 }}
                  />
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Row 5: Priority Care Queue + Recent Automation & Scans Timeline */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <CalendarMonthIcon color="primary" />
                <Box>
                  <Typography variant="h6">Priority Certificate Care Queue</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Certificates needing immediate renewal or validation attention
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(2)} endIcon={<ArrowForwardIcon />}>
                All Alerts
              </Button>
            </Stack>
            <Stack spacing={1.2}>
              {data.critical_alerts.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  All certificates are healthy — no open alerts.
                </Typography>
              ) : (
                data.critical_alerts.map((a) => (
                  <Paper
                    key={a.id}
                    onClick={() => onSelectCert(a.certificate_id)}
                    sx={{
                      p: 1.6,
                      cursor: "pointer",
                      bgcolor: "background.default",
                      boxShadow: "none",
                      borderRadius: 3.5,
                      "&:hover": {
                        borderColor: "primary.main",
                        transform: "translateX(5px)",
                      },
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
                          <Chip size="small" label={a.severity} color={severityColor(a.severity)} />
                          <Typography variant="body2" fontWeight={700}>
                            {a.title}
                          </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {a.recommended_action} · {a.channels_notified.join(", ")}
                        </Typography>
                      </Box>
                      <Chip size="small" label={a.cloud_provider || "Cloud"} variant="outlined" />
                    </Stack>
                  </Paper>
                ))
              )}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Box>
                <Typography variant="h6">Recent Automation & Scans</Typography>
                <Typography variant="caption" color="text.secondary">
                  Latest renewal approvals and discovery sweeps
                </Typography>
              </Box>
              <Button size="small" onClick={() => onNavigateTab(4)} endIcon={<ArrowForwardIcon />}>
                Discovery
              </Button>
            </Stack>
            <Stack spacing={1.5} sx={{ pl: 1.6, borderLeft: `2px solid ${theme.palette.divider}` }}>
              {data.recent_renewals.slice(0, 3).map((r) => (
                <Box key={r.id} sx={{ position: "relative", pl: 1.5 }}>
                  <Box
                    sx={{
                      position: "absolute",
                      left: -22,
                      top: 6,
                      width: 11,
                      height: 11,
                      borderRadius: "50%",
                      bgcolor:
                        r.stage === "completed"
                          ? "#10b981"
                          : r.stage === "failed"
                            ? "#ef4444"
                            : "#f59e0b",
                      border: `2px solid ${theme.palette.background.paper}`,
                    }}
                  />
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={700}>
                      {r.workflow_uid} · {r.common_name}
                    </Typography>
                    <Chip
                      size="small"
                      label={r.stage.replace("_", " ")}
                      color={
                        r.stage === "completed"
                          ? "success"
                          : r.stage === "failed"
                            ? "error"
                            : "warning"
                      }
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    CA: {r.ca_provider} · Targets: {r.verified_targets}/{r.total_targets}
                  </Typography>
                </Box>
              ))}
              {data.recent_scans.slice(0, 2).map((s) => (
                <Box key={s.id} sx={{ position: "relative", pl: 1.5 }}>
                  <Box
                    sx={{
                      position: "absolute",
                      left: -22,
                      top: 6,
                      width: 11,
                      height: 11,
                      borderRadius: "50%",
                      bgcolor: "#6d5dfc",
                      border: `2px solid ${theme.palette.background.paper}`,
                    }}
                  />
                  <Typography variant="body2" fontWeight={700}>
                    Scan: {s.scan_type}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {s.summary} ({s.duration_ms}ms)
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Stack>
  );
};
