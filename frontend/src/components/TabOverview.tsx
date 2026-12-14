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
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import ShieldIcon from "@mui/icons-material/Shield";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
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
    <Stack alignItems="center" spacing={0.8} className="clm-ring-hover" sx={{ cursor: "default" }}>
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
    const weak = certificates.filter(
      (c) => c.weak_algorithm || (c.key_algorithm === "RSA" && c.key_size < 2048)
    ).length;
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

  // 2x2 Executive Metric Grid (replaces the old 6-column cramped row)
  const heroMetrics = [
    {
      label: "Total Managed Certificates",
      value: data.total_certificates,
      pill: `${data.active_certificates} active`,
      sub: `${data.shadow_certificates} shadow · ${data.orphan_certificates} unowned`,
      color: "#3874ff",
      well: isLight ? "#eef4ff" : "rgba(56,116,255,0.18)",
      icon: <ShieldIcon fontSize="small" />,
      tab: 1,
    },
    {
      label: "Expiring Within 30 Days",
      value: data.expiring_in_30_days,
      pill: `${data.expiring_in_7_days} critical ≤ 7d`,
      sub: "Automated escalation thresholds",
      color: "#e5780b",
      well: isLight ? "#fff6e9" : "rgba(229,120,11,0.18)",
      icon: <WarningAmberIcon fontSize="small" />,
      tab: 2,
    },
    {
      label: "Expired & Revoked Queue",
      value: data.expired_certificates + data.revoked_certificates,
      pill: `${data.expired_certificates} expired`,
      sub: `${data.revoked_certificates} revoked by CA (OCSP/CRL)`,
      color: "#fa3b1d",
      well: isLight ? "#ffece9" : "rgba(250,59,29,0.18)",
      icon: <ErrorOutlineIcon fontSize="small" />,
      tab: 2,
    },
    {
      label: "Renewal Automation SLA",
      value: `${data.renewal_success_rate}%`,
      pill: "Verified TLS",
      sub: `Security ${data.average_security_score}/100 · Policy ${data.compliance_score}%`,
      color: "#25b003",
      well: isLight ? "#ebf9e6" : "rgba(37,176,3,0.18)",
      icon: <AutorenewIcon fontSize="small" />,
      tab: 6,
    },
  ];

  const maxBucket = Math.max(...data.expiry_buckets.map((b) => b.count), 1);

  return (
    <Stack spacing={3}>
      {/* Row 1: Asymmetric 2-Zone Executive Split (7 cols 2x2 Metrics + 5 cols Posture Rings & Actions) */}
      <Grid container spacing={2.5} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper
            className="clm-bento-pop"
            sx={{
              p: 2.6,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              background: isLight
                ? "linear-gradient(135deg, #f8faff 0%, #ffffff 55%, #f3f8ff 100%)"
                : "linear-gradient(135deg, #171d2e 0%, #141824 60%, #131c2b 100%)",
            }}
          >
            <Box sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.6 }}>
                <Box
                  className="clm-pulse-dot"
                  sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#25b003" }}
                />
                <Typography variant="subtitle2" color="primary.main">
                  Global Trust &amp; PKI Control Plane
                </Typography>
              </Stack>
              <Typography variant="h5" sx={{ mb: 0.4 }}>
                Multi-Cloud Certificate Posture &amp; Trust Telemetry
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Unified lifecycle governance across {applications.length} business service(s), {issuers.length} certificate authorities, and{" "}
                {policies.filter((p) => p.enabled).length} enforced policies — zero private-key custody.
              </Typography>
            </Box>

            <Grid container spacing={2}>
              {heroMetrics.map((m, idx) => (
                <Grid key={m.label} size={{ xs: 12, sm: 6 }}>
                  <Paper
                    className="clm-hover-card"
                    onClick={() => onNavigateTab(m.tab)}
                    sx={{
                      p: 2.2,
                      height: "100%",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      bgcolor: "background.paper",
                      animation: `bentoPopIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) ${idx * 0.05}s both`,
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1}
                      sx={{ mb: 1.5 }}
                    >
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 2,
                          bgcolor: m.well,
                          color: m.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {m.icon}
                      </Box>
                      <Chip
                        size="small"
                        label={m.pill}
                        sx={{
                          bgcolor: m.well,
                          color: m.color,
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                        }}
                      />
                    </Stack>
                    <Box>
                      <Typography variant="h4" sx={{ fontVariantNumeric: "tabular-nums", mb: 0.3 }}>
                        {m.value}
                      </Typography>
                      <Typography variant="body2" fontWeight={700} sx={{ mb: 0.2 }}>
                        {m.label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {m.sub}
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper
            className="clm-bento-pop"
            sx={{
              p: 2.6,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="h6">Trust Posture &amp; Quick Operations</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Real-time cryptographic hygiene, policy compliance &amp; renewal SLA
                  </Typography>
                </Box>
                <Chip size="small" label="Live" color="success" />
              </Stack>

              <Box
                sx={{
                  p: 2.2,
                  mb: 2.5,
                  borderRadius: 2,
                  bgcolor: "background.default",
                  border: `1px solid ${theme.palette.divider}`,
                  display: "flex",
                  justifyContent: "space-around",
                  alignItems: "center",
                }}
              >
                <RingGauge
                  value={data.average_security_score}
                  label="Security"
                  color="#3874ff"
                  bgTrack={isLight ? "#eef4ff" : "rgba(56,116,255,0.2)"}
                />
                <RingGauge
                  value={data.compliance_score}
                  label="Compliance"
                  color="#25b003"
                  bgTrack={isLight ? "#ebf9e6" : "rgba(37,176,3,0.2)"}
                />
                <RingGauge
                  value={data.renewal_success_rate}
                  label="Renewal SLA"
                  color="#0097eb"
                  bgTrack={isLight ? "#e6f5fe" : "rgba(0,151,235,0.2)"}
                />
              </Box>
            </Box>

            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.2 }}>
                Quick Operations
              </Typography>
              <Grid container spacing={1.2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    color="secondary"
                    startIcon={<CloudSyncIcon />}
                    disabled={quickBusy !== null}
                    onClick={() => runQuickAction("sync", () => clmApi.syncDiscovery({}))}
                    sx={{ whiteSpace: "nowrap", py: 1 }}
                  >
                    {quickBusy === "sync" ? "Syncing..." : "Sync Discovery"}
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    startIcon={<SecurityIcon />}
                    disabled={quickBusy !== null}
                    onClick={() => runQuickAction("sec", () => clmApi.runSecurityAssess())}
                    sx={{ whiteSpace: "nowrap", py: 1 }}
                  >
                    {quickBusy === "sec" ? "Assessing..." : "Security Scan"}
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    color="warning"
                    startIcon={<NotificationsActiveIcon />}
                    disabled={quickBusy !== null}
                    onClick={() => runQuickAction("exp", () => clmApi.evaluateAlerts())}
                    sx={{ whiteSpace: "nowrap", py: 1 }}
                  >
                    {quickBusy === "exp" ? "Evaluating..." : "Check Expiry"}
                  </Button>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => onNavigateTab(10)}
                    sx={{ whiteSpace: "nowrap", py: 1 }}
                  >
                    Automations
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Row 2: Expiry Horizon Chart (7 cols) + Cloud & Infrastructure Mix (5 cols) */}
      <Grid container spacing={2.5} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper
            className="clm-bento-pop"
            sx={{
              p: 2.6,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="h6">Expiry Horizon Overview</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Validity distribution across all discovery channels
                  </Typography>
                </Box>
                <Button size="small" onClick={() => onNavigateTab(2)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                  Open Schedule
                </Button>
              </Stack>

              <Box
                sx={{
                  display: "flex",
                  alignItems: "flex-end",
                  gap: { xs: 1, sm: 2 },
                  height: 220,
                  pt: 2,
                  px: 1.5,
                  borderRadius: 2,
                  bgcolor: "background.default",
                  border: `1px solid ${theme.palette.divider}`,
                  pb: 1.5,
                }}
              >
                {data.expiry_buckets.map((b, idx) => {
                  const heightPct = Math.max((b.count / maxBucket) * 145, 14);
                  const barColor =
                    b.bucket === "Expired" || b.bucket === "0-7d"
                      ? "#fa3b1d"
                      : b.bucket === "8-15d" || b.bucket === "16-30d"
                      ? "#e5780b"
                      : b.bucket === "31-60d" || b.bucket === "61-90d"
                      ? "#3874ff"
                      : "#25b003";
                  return (
                    <Box
                      key={b.bucket}
                      className="clm-bar-item"
                      sx={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        height: "100%",
                        cursor: "pointer",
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

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper
            className="clm-bento-pop"
            sx={{
              p: 2.6,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="h6">Cloud & Infrastructure Mix</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Certificate distribution across cloud providers & hosts
                  </Typography>
                </Box>
                <Button size="small" onClick={() => onNavigateTab(4)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                  Discovery
                </Button>
              </Stack>

              <Stack spacing={1.5}>
                {data.provider_distribution.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No certificates in active scope.
                  </Typography>
                ) : (
                  data.provider_distribution.map((p) => {
                    const pct = Math.round((p.count / Math.max(data.total_certificates, 1)) * 100);
                    return (
                      <Box
                        key={p.provider}
                        className="clm-hover-item"
                        sx={{
                          p: 1.2,
                          borderRadius: 2,
                          bgcolor: "background.default",
                          border: `1px solid ${theme.palette.divider}`,
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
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
                          <Typography variant="body2" color="text.secondary" fontWeight={700}>
                            {p.count} ({pct}%)
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            height: 8,
                            borderRadius: 9999,
                            bgcolor: isLight ? "#e3e6ed" : "rgba(255,255,255,0.08)",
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
      </Grid>

      {/* Row 3: Expiring Soon Spotlight Table + Cryptographic Hygiene */}
      <Grid container spacing={2.5} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 1.8 }}>
              <Box>
                <Typography variant="h6">Upcoming Expirations Spotlight</Typography>
                <Typography variant="caption" color="text.secondary">
                  Nearest certificates requiring attention across clouds and hosts
                </Typography>
              </Box>
              <Button size="small" onClick={() => onNavigateTab(1)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                Full Inventory
              </Button>
            </Stack>

            {upcomingCerts.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No certificates in active scope.
              </Typography>
            ) : (
              <TableContainer sx={{ overflowX: "auto" }}>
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
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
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
                            {c.days_remaining <= 0
                              ? `Expired (${Math.abs(c.days_remaining)}d)`
                              : `${c.days_remaining}d left`}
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
              </TableContainer>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <KeyIcon color="secondary" />
                <Box>
                  <Typography variant="h6">Cryptographic & Key Hygiene</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Algorithm mix, vault isolation & CT coverage
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(3)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                Findings ({findings.length})
              </Button>
            </Stack>

            <Stack spacing={1.6}>
              <Box className="clm-hover-item" sx={{ p: 1.6, borderRadius: 2, bgcolor: "background.default", border: `1px solid ${theme.palette.divider}` }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.6 }}>
                  <Typography variant="body2" fontWeight={600}>
                    Strong RSA (&ge;2048) & ECDSA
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
                  ECDSA: {cryptoBreakdown.ecdsa} · RSA &ge;2048: {cryptoBreakdown.rsaStrong} · Weak: {cryptoBreakdown.weak}
                </Typography>
              </Box>

              <Box className="clm-hover-item" sx={{ p: 1.6, borderRadius: 2, bgcolor: "background.default", border: `1px solid ${theme.palette.divider}` }}>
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

              <Box className="clm-hover-item" sx={{ p: 1.6, borderRadius: 2, bgcolor: "background.default", border: `1px solid ${theme.palette.divider}` }}>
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
                    borderRadius: 2,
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
      <Grid container spacing={2.5} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <HubIcon color="primary" />
                <Box>
                  <Typography variant="h6">Application Impact Mapping</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Business services and dependent endpoints protected by CLM
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(5)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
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
                    className="clm-hover-item"
                    onClick={() => onNavigateTab(5)}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: "background.default",
                      border: `1px solid ${theme.palette.divider}`,
                      cursor: "pointer",
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 0.4 }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                        <Chip size="small" label={app.criticality} color={app.criticality === "Tier-1" ? "error" : "default"} />
                        <Typography variant="body2" fontWeight={700} noWrap>
                          {app.name}
                        </Typography>
                      </Stack>
                      <Chip size="small" label={`Risk: ${app.highest_risk}`} color={severityColor(app.highest_risk)} sx={{ flexShrink: 0 }} />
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
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <AccountBalanceIcon color="success" />
                <Box>
                  <Typography variant="h6">Certificate Authorities & Governance</Typography>
                  <Typography variant="caption" color="text.secondary">
                    CA spend (${totalCaSpend.toLocaleString()}/yr) & top policy compliance
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(8)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                Policies
              </Button>
            </Stack>

            <Grid container spacing={1.5} sx={{ mb: 2 }}>
              {issuers.slice(0, 4).map((iss) => (
                <Grid key={iss.id} size={{ xs: 12, sm: 6 }}>
                  <Box
                    className="clm-hover-item"
                    onClick={() => onNavigateTab(7)}
                    sx={{
                      p: 1.4,
                      height: "100%",
                      borderRadius: 2,
                      bgcolor: "background.default",
                      border: `1px solid ${theme.palette.divider}`,
                      cursor: "pointer",
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Typography variant="body2" fontWeight={700} noWrap>
                        {iss.name}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${iss.active_cert_count} certs`}
                        color={iss.is_approved ? "success" : "error"}
                        sx={{ flexShrink: 0 }}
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
      <Grid container spacing={2.5} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <CalendarMonthIcon color="primary" />
                <Box>
                  <Typography variant="h6">Critical Incident &amp; Escalation Queue</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Certificates requiring immediate renewal, remediation, or chain validation
                  </Typography>
                </Box>
              </Stack>
              <Button size="small" onClick={() => onNavigateTab(2)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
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
                      borderRadius: 2,
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
                          <Chip size="small" label={a.severity} color={severityColor(a.severity)} />
                          <Typography variant="body2" fontWeight={700} noWrap>
                            {a.title}
                          </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {a.recommended_action} · {a.channels_notified.join(", ")}
                        </Typography>
                      </Box>
                      <Chip size="small" label={a.cloud_provider || "Cloud"} variant="outlined" sx={{ flexShrink: 0 }} />
                    </Stack>
                  </Paper>
                ))
              )}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper className="clm-bento-pop" sx={{ p: 2.6, height: "100%" }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ mb: 2 }}>
              <Box>
                <Typography variant="h6">Recent Automation & Scans</Typography>
                <Typography variant="caption" color="text.secondary">
                  Latest renewal approvals and discovery sweeps
                </Typography>
              </Box>
              <Button size="small" onClick={() => onNavigateTab(4)} endIcon={<ArrowForwardIcon />} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                Discovery
              </Button>
            </Stack>
            <Stack spacing={1.5} sx={{ pl: 1.6, borderLeft: `2px solid ${theme.palette.divider}` }}>
              {data.recent_renewals.slice(0, 3).map((r) => (
                <Box key={r.id} className="clm-hover-item" sx={{ position: "relative", pl: 1.5, py: 0.5, borderRadius: 2 }}>
                  <Box
                    sx={{
                      position: "absolute",
                      left: -22,
                      top: 10,
                      width: 11,
                      height: 11,
                      borderRadius: "50%",
                      bgcolor:
                        r.stage === "completed"
                          ? "#25b003"
                          : r.stage === "failed"
                          ? "#fa3b1d"
                          : "#e5780b",
                      border: `2px solid ${theme.palette.background.paper}`,
                    }}
                  />
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Typography variant="body2" fontWeight={700} noWrap>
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
                      sx={{ flexShrink: 0 }}
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    CA: {r.ca_provider} · Targets: {r.verified_targets}/{r.total_targets}
                  </Typography>
                </Box>
              ))}
              {data.recent_scans.slice(0, 2).map((s) => (
                <Box key={s.id} className="clm-hover-item" sx={{ position: "relative", pl: 1.5, py: 0.5, borderRadius: 2 }}>
                  <Box
                    sx={{
                      position: "absolute",
                      left: -22,
                      top: 10,
                      width: 11,
                      height: 11,
                      borderRadius: "50%",
                      bgcolor: "#3874ff",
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
