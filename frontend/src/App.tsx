import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  AppBar,
  Autocomplete,
  Avatar,
  Badge,
  Box,
  Breadcrumbs,
  Button,
  Chip,
  CircularProgress,
  Container,
  CssBaseline,
  Divider,
  FormControlLabel,
  IconButton,
  PaletteMode,
  Popover,
  Stack,
  Switch,
  TextField,
  ThemeProvider,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import MenuIcon from "@mui/icons-material/Menu";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import SearchIcon from "@mui/icons-material/Search";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";

import { clmApi } from "./api";
import { createAppTheme, severityColor } from "./theme";
import {
  AlertItem,
  ApplicationMapping,
  AuditLog,
  AutomationRule,
  AutomationRun,
  Certificate,
  CloudAccount,
  ExpiryThreshold,
  GovernancePolicy,
  Issuer,
  IssuerValidityRecord,
  NotificationDispatch,
  OverviewResponse,
  PlatformSettings,
  RenewalTicket,
  RenewalWorkflow,
  ScanHistory,
  SecurityFinding,
} from "./types";
import {
  DRAWER_WIDTH,
  MINI_DRAWER_WIDTH,
  SidebarNav,
  getTabTitle,
} from "./components/SidebarNav";
import { CertificateDetailDrawer } from "./components/CertificateDetailDrawer";
import { AzureAuthDialog } from "./components/AzureAuthDialog";
import { TabOverview } from "./components/TabOverview";
import { TabInventory } from "./components/TabInventory";
import { TabExpiry } from "./components/TabExpiry";
import { TabSecurity } from "./components/TabSecurity";
import { TabDiscovery } from "./components/TabDiscovery";
import { TabApplications } from "./components/TabApplications";
import { TabRenewals } from "./components/TabRenewals";
import { TabAuthorities } from "./components/TabAuthorities";
import { TabCompliance } from "./components/TabCompliance";
import { TabAudit } from "./components/TabAudit";
import { TabAutomations } from "./components/TabAutomations";

export const App: React.FC = () => {
  const [themeMode, setThemeMode] = useState<PaletteMode>(() => {
    const saved = localStorage.getItem("clm-theme-mode");
    return saved === "dark" ? "dark" : "light";
  });
  const theme = useMemo(() => createAppTheme(themeMode), [themeMode]);
  const isLight = themeMode === "light";

  const [tab, setTab] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedCertId, setSelectedCertId] = useState<number | null>(null);
  const [azureModalOpen, setAzureModalOpen] = useState(false);
  const [notifAnchor, setNotifAnchor] = useState<HTMLElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [thresholds, setThresholds] = useState<ExpiryThreshold[]>([]);
  const [findings, setFindings] = useState<SecurityFinding[]>([]);
  const [accounts, setAccounts] = useState<CloudAccount[]>([]);
  const [scans, setScans] = useState<ScanHistory[]>([]);
  const [applications, setApplications] = useState<ApplicationMapping[]>([]);
  const [renewals, setRenewals] = useState<RenewalWorkflow[]>([]);
  const [issuers, setIssuers] = useState<Issuer[]>([]);
  const [policies, setPolicies] = useState<GovernancePolicy[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [autoRules, setAutoRules] = useState<AutomationRule[]>([]);
  const [autoRuns, setAutoRuns] = useState<AutomationRun[]>([]);
  const [renewalTickets, setRenewalTickets] = useState<RenewalTicket[]>([]);
  const [notifDispatches, setNotifDispatches] = useState<NotificationDispatch[]>([]);
  const [issuerValidity, setIssuerValidity] = useState<IssuerValidityRecord[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        cfg,
        ov,
        certs,
        al,
        th,
        fnd,
        acc,
        sc,
        apps,
        ren,
        iss,
        pol,
        aud,
        rules,
        runs,
        tickets,
        notifs,
        issVal,
      ] = await Promise.all([
        clmApi.getSettings(),
        clmApi.getOverview(),
        clmApi.getCertificates(),
        clmApi.getAlerts(),
        clmApi.getExpiryThresholds(),
        clmApi.getSecurityFindings(),
        clmApi.getCloudAccounts(),
        clmApi.getScanHistory(),
        clmApi.getApplications(),
        clmApi.getRenewals(),
        clmApi.getIssuers(),
        clmApi.getPolicies(),
        clmApi.getAuditLogs(),
        clmApi.getAutomationRules(),
        clmApi.getAutomationRuns(),
        clmApi.getRenewalTickets(),
        clmApi.getNotifications(),
        clmApi.getIssuerValidity(),
      ]);
      setSettings(cfg);
      setOverview(ov);
      setCertificates(certs);
      setAlerts(al);
      setThresholds(th);
      setFindings(fnd);
      setAccounts(acc);
      setScans(sc);
      setApplications(apps);
      setRenewals(ren);
      setIssuers(iss);
      setPolicies(pol);
      setAuditLogs(aud);
      setAutoRules(rules);
      setAutoRuns(runs);
      setRenewalTickets(tickets);
      setNotifDispatches(notifs);
      setIssuerValidity(issVal);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load CLM backend");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleTheme = () => {
    const next: PaletteMode = themeMode === "light" ? "dark" : "light";
    setThemeMode(next);
    localStorage.setItem("clm-theme-mode", next);
  };

  const handleToggleMock = async (enabled: boolean) => {
    try {
      await clmApi.toggleMockData(enabled);
      setStatusNotice(
        enabled
          ? "Mock Data Enabled — showing multi-cloud sample inventory alongside any live records."
          : "Mock Data Disabled — showing live authenticated & scanned certificate inventory only."
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to toggle mock data mode");
    }
  };

  const openAlerts = alerts.filter((a) => a.status === "open");
  const pendingRenewalsCount = renewals.filter(
    (r) => r.stage === "pending_approval" || r.stage === "failed"
  ).length;
  const activeDrawerW = sidebarCollapsed ? MINI_DRAWER_WIDTH : DRAWER_WIDTH;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
        <SidebarNav
          activeTab={tab}
          mobileOpen={mobileOpen}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onCloseMobile={() => setMobileOpen(false)}
          onSelectTab={(t) => setTab(t)}
          counts={{
            certs: certificates.length,
            openAlerts: openAlerts.length,
            openFindings: findings.length,
            pendingRenewals: pendingRenewalsCount,
          }}
          settings={settings}
          onOpenAzureAuth={() => setAzureModalOpen(true)}
        />

        <Box
          sx={{
            flexGrow: 1,
            width: { md: `calc(100% - ${activeDrawerW}px)` },
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            transition: "width 0.22s ease",
          }}
        >
          {/* TailwindAdmin React Clean Top Header Bar */}
          <AppBar
            position="sticky"
            elevation={0}
            color="inherit"
            sx={{
              bgcolor: isLight ? "rgba(255, 255, 255, 0.9)" : "rgba(17, 24, 39, 0.9)",
              backdropFilter: "blur(10px)",
              borderBottom: `1px solid ${theme.palette.divider}`,
              borderTop: "none",
              borderLeft: "none",
              borderRight: "none",
            }}
          >
            <Toolbar
              sx={{
                minHeight: "64px !important",
                justifyContent: "space-between",
                gap: 2,
                px: { xs: 2, sm: 3 },
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
                <IconButton
                  color="inherit"
                  edge="start"
                  onClick={() => setMobileOpen(true)}
                  sx={{ display: { md: "none" } }}
                >
                  <MenuIcon />
                </IconButton>

                <Autocomplete
                  size="small"
                  options={certificates}
                  getOptionLabel={(opt) => `${opt.common_name} (${opt.cloud_provider})`}
                  onChange={(_, val) => {
                    if (val) setSelectedCertId(val.id);
                  }}
                  sx={{ width: { xs: "100%", sm: 290, md: 340 } }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="Search certificates, domains, CAs..."
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          bgcolor: isLight ? "#f8fafc" : "#0f172a",
                          borderRadius: 2,
                          fontSize: "0.84rem",
                        },
                      }}
                      slotProps={{
                        input: {
                          ...params.InputProps,
                          startAdornment: (
                            <>
                              <SearchIcon fontSize="small" sx={{ mr: 0.8, color: "text.secondary" }} />
                              {params.InputProps.startAdornment}
                            </>
                          ),
                        },
                      }}
                    />
                  )}
                />
              </Stack>

              <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap" useFlexGap>
                <Box
                  sx={{
                    px: 1.4,
                    py: 0.25,
                    borderRadius: 9999,
                    border: `1px solid ${theme.palette.divider}`,
                    bgcolor: isLight ? "#f8fafc" : "#0f172a",
                  }}
                >
                  <FormControlLabel
                    sx={{ m: 0 }}
                    control={
                      <Switch
                        size="small"
                        color="warning"
                        checked={settings?.mock_data_enabled ?? true}
                        onChange={(e) => handleToggleMock(e.target.checked)}
                      />
                    }
                    label={
                      <Typography variant="caption" fontWeight={700}>
                        Mock: {settings?.mock_data_enabled ?? true ? "ON" : "OFF"}
                      </Typography>
                    }
                  />
                </Box>

                <Tooltip title="Critical & High Alerts">
                  <IconButton
                    size="small"
                    onClick={(e) => setNotifAnchor(e.currentTarget)}
                    sx={{
                      bgcolor: isLight ? "#f8fafc" : "#0f172a",
                      border: `1px solid ${theme.palette.divider}`,
                    }}
                  >
                    <Badge badgeContent={openAlerts.length} color="error" max={99}>
                      <NotificationsNoneIcon fontSize="small" />
                    </Badge>
                  </IconButton>
                </Tooltip>

                <Tooltip title={`Switch to ${themeMode === "light" ? "Dark" : "Light"} Theme`}>
                  <IconButton
                    size="small"
                    onClick={handleToggleTheme}
                    sx={{
                      bgcolor: isLight ? "#f8fafc" : "#0f172a",
                      border: `1px solid ${theme.palette.divider}`,
                    }}
                  >
                    {themeMode === "light" ? (
                      <DarkModeOutlinedIcon fontSize="small" />
                    ) : (
                      <LightModeOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </Tooltip>

                <Tooltip title="Refresh CLM Data">
                  <IconButton
                    onClick={loadAll}
                    size="small"
                    sx={{
                      bgcolor: isLight ? "#f8fafc" : "#0f172a",
                      border: `1px solid ${theme.palette.divider}`,
                      color: "primary.main",
                    }}
                  >
                    <RefreshIcon fontSize="small" />
                  </IconButton>
                </Tooltip>

                <Button
                  size="small"
                  variant={settings?.azure_auth_enabled ? "outlined" : "contained"}
                  color={settings?.azure_auth_enabled ? "success" : "primary"}
                  startIcon={
                    settings?.azure_auth_enabled ? (
                      <CloudDoneIcon fontSize="small" />
                    ) : (
                      <Avatar sx={{ width: 20, height: 20, bgcolor: "rgba(255,255,255,0.24)" }}>
                        <VpnKeyIcon sx={{ fontSize: 13 }} />
                      </Avatar>
                    )
                  }
                  onClick={() => setAzureModalOpen(true)}
                  sx={{ borderRadius: 2, px: 1.8, whiteSpace: "nowrap" }}
                >
                  {settings?.azure_auth_enabled
                    ? settings.azure_principal_name || "Azure Connected"
                    : "Azure Sign-In"}
                </Button>
              </Stack>
            </Toolbar>
          </AppBar>

          <Popover
            open={Boolean(notifAnchor)}
            anchorEl={notifAnchor}
            onClose={() => setNotifAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{ paper: { sx: { width: 360, p: 2, mt: 1 } } }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
              <Typography variant="subtitle1">Open Alerts ({openAlerts.length})</Typography>
              <Button
                size="small"
                onClick={() => {
                  setNotifAnchor(null);
                  setTab(2);
                }}
              >
                View All
              </Button>
            </Stack>
            <Divider sx={{ mb: 1.2 }} />
            <Stack spacing={1} sx={{ maxHeight: 320, overflowY: "auto" }}>
              {openAlerts.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  All clear — no open alerts.
                </Typography>
              ) : (
                openAlerts.slice(0, 6).map((a) => (
                  <Box
                    key={a.id}
                    onClick={() => {
                      setNotifAnchor(null);
                      setSelectedCertId(a.certificate_id);
                    }}
                    sx={{
                      p: 1.1,
                      borderRadius: 2,
                      cursor: "pointer",
                      bgcolor: "background.default",
                      border: `1px solid ${theme.palette.divider}`,
                      "&:hover": { borderColor: "primary.main" },
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.3 }}>
                      <Chip size="small" label={a.severity} color={severityColor(a.severity)} />
                      <Typography variant="caption" fontWeight={700} noWrap>
                        {a.common_name}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {a.title}
                    </Typography>
                  </Box>
                ))
              )}
            </Stack>
          </Popover>

          <Container maxWidth="xl" sx={{ mt: 3, pb: 6, flex: 1 }}>
            {/* TailwindAdmin Page Header & Breadcrumbs */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              spacing={1.5}
              sx={{ mb: 3 }}
            >
              <Box>
                <Typography variant="h5">{getTabTitle(tab)}</Typography>
                <Breadcrumbs
                  separator={<NavigateNextIcon fontSize="small" />}
                  sx={{ mt: 0.3, "& .MuiBreadcrumbs-li": { fontSize: "0.78rem" } }}
                >
                  <Typography variant="caption" color="text.secondary">
                    CloudSecOps 360
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Certificates
                  </Typography>
                  <Typography variant="caption" color="primary.main" fontWeight={600}>
                    {getTabTitle(tab)}
                  </Typography>
                </Breadcrumbs>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  size="small"
                  icon={<ShieldOutlinedIcon sx={{ fontSize: 15 }} />}
                  label="Zero-Key Storage Active"
                  sx={{
                    bgcolor: isLight ? "#eef2ff" : "rgba(79,70,229,0.16)",
                    color: isLight ? "#4338ca" : "#a5b4fc",
                    border: isLight ? "1px solid #c7d2fe" : "1px solid rgba(99,102,241,0.3)",
                  }}
                />
                <Chip
                  size="small"
                  label={settings?.mock_data_enabled ? "Demo + Live Scope" : "Live Cloud Scope"}
                  sx={{
                    bgcolor: isLight ? "#ecfdf5" : "rgba(16,185,129,0.15)",
                    color: isLight ? "#047857" : "#6ee7b7",
                    border: isLight ? "1px solid #a7f3d0" : "1px solid rgba(16,185,129,0.3)",
                  }}
                />
              </Stack>
            </Stack>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                {error}
              </Alert>
            )}

            {statusNotice && (
              <Alert severity="info" sx={{ mb: 2 }} onClose={() => setStatusNotice(null)}>
                {statusNotice}
              </Alert>
            )}

            {settings &&
              !settings.mock_data_enabled &&
              overview &&
              overview.total_certificates === 0 && (
                <Alert
                  severity={settings.azure_auth_enabled ? "info" : "warning"}
                  sx={{ mb: 2.5 }}
                  action={
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      {!settings.azure_auth_enabled ? (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => setAzureModalOpen(true)}
                          sx={{ whiteSpace: "nowrap" }}
                        >
                          Authenticate Azure Portal
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => setAzureModalOpen(true)}
                          sx={{ whiteSpace: "nowrap" }}
                        >
                          Re-Sync Azure
                        </Button>
                      )}
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => setTab(4)}
                        sx={{ whiteSpace: "nowrap" }}
                      >
                        Scan Live Endpoint
                      </Button>
                      <Button
                        size="small"
                        onClick={() => handleToggleMock(true)}
                        sx={{ whiteSpace: "nowrap" }}
                      >
                        Re-Enable Mock Data
                      </Button>
                    </Stack>
                  }
                >
                  {settings.azure_auth_enabled ? (
                    <>
                      <strong>Azure Portal Connected ({settings.azure_principal_name}).</strong>{" "}
                      Connected subscription(s):{" "}
                      {settings.azure_subscriptions.join(", ") || "None"} — currently{" "}
                      <strong>0 certificates</strong> exist in Azure Key Vault, Application Gateway,
                      or App Services. Scan any live TLS endpoint in Cloud Discovery or switch Mock
                      Data ON to explore sample data.
                    </>
                  ) : (
                    <>
                      <strong>Mock Data is Disabled.</strong> No live certificates are loaded yet.
                      Authenticate with Azure Portal (Microsoft Entra ID) to load your live Azure
                      inventory, or scan a live TLS endpoint in Cloud Discovery.
                    </>
                  )}
                </Alert>
              )}

            {loading && !overview ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 14 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Box key={tab} className="clm-fade-in">
                {tab === 0 && overview && (
                  <TabOverview
                    data={overview}
                    certificates={certificates}
                    applications={applications}
                    issuers={issuers}
                    policies={policies}
                    findings={findings}
                    onSelectCert={(id) => setSelectedCertId(id)}
                    onNavigateTab={(t) => setTab(t)}
                    onRefresh={loadAll}
                  />
                )}
                {tab === 1 && (
                  <TabInventory
                    certificates={certificates}
                    onSelectCert={(id) => setSelectedCertId(id)}
                    onRefresh={loadAll}
                  />
                )}
                {tab === 2 && (
                  <TabExpiry
                    alerts={alerts}
                    thresholds={thresholds}
                    onSelectCert={(id) => setSelectedCertId(id)}
                    onRefresh={loadAll}
                  />
                )}
                {tab === 3 && (
                  <TabSecurity
                    findings={findings}
                    onSelectCert={(id) => setSelectedCertId(id)}
                    onRefresh={loadAll}
                  />
                )}
                {tab === 4 && (
                  <TabDiscovery accounts={accounts} scans={scans} onRefresh={loadAll} />
                )}
                {tab === 5 && (
                  <TabApplications
                    applications={applications}
                    onSelectCert={(id) => setSelectedCertId(id)}
                  />
                )}
                {tab === 6 && (
                  <TabRenewals
                    renewals={renewals}
                    certificates={certificates}
                    onSelectCert={(id) => setSelectedCertId(id)}
                    onRefresh={loadAll}
                  />
                )}
                {tab === 7 && <TabAuthorities issuers={issuers} />}
                {tab === 8 && <TabCompliance policies={policies} onRefresh={loadAll} />}
                {tab === 9 && (
                  <TabAudit logs={auditLogs} onSelectCert={(id) => setSelectedCertId(id)} />
                )}
                {tab === 10 && (
                  <TabAutomations
                    rules={autoRules}
                    runs={autoRuns}
                    tickets={renewalTickets}
                    notifications={notifDispatches}
                    issuerValidity={issuerValidity}
                    onSelectCert={(id) => setSelectedCertId(id)}
                    onRefresh={loadAll}
                  />
                )}
              </Box>
            )}
          </Container>
        </Box>

        <CertificateDetailDrawer
          certificateId={selectedCertId}
          onClose={() => setSelectedCertId(null)}
          onRefresh={loadAll}
        />

        <AzureAuthDialog
          open={azureModalOpen}
          settings={settings}
          onClose={() => setAzureModalOpen(false)}
          onSuccess={async (msg) => {
            setStatusNotice(msg);
            await loadAll();
          }}
        />
      </Box>
    </ThemeProvider>
  );
};
