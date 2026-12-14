import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  AppBar,
  Autocomplete,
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
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import SearchIcon from "@mui/icons-material/Search";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";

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
  BottomLeftSyncDock,
  LeftSidebarNav,
  MobileNavDrawer,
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
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem("clm-sidebar-open");
    return saved !== "false";
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      localStorage.setItem("clm-sidebar-open", String(next));
      return next;
    });
  };
  const [selectedCertId, setSelectedCertId] = useState<number | null>(null);
  const [azureModalOpen, setAzureModalOpen] = useState(false);
  const [notifAnchor, setNotifAnchor] = useState<HTMLElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [azureSyncing, setAzureSyncing] = useState(false);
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

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  const handleForceSync = async () => {
    setAzureSyncing(true);
    setError(null);
    try {
      if (settings?.azure_auth_enabled) {
        const res = await clmApi.syncAzureNow();
        setStatusNotice(
          `Azure force sync completed: ${res.certs_discovered} certificate(s) across ${res.subscriptions.length} subscription(s).`
        );
      } else {
        const res = await clmApi.syncDiscovery({});
        setStatusNotice(
          `Discovery force sync completed across ${res.synced_sources} source(s).`
        );
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Force sync failed");
    } finally {
      setAzureSyncing(false);
    }
  };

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
  const navCounts = {
    certs: certificates.length,
    openAlerts: openAlerts.length,
    openFindings: findings.length,
    pendingRenewals: pendingRenewalsCount,
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default", display: "flex", flexDirection: "column" }}>
        {/* Phoenix Top Header Bar (52px) with Hide/Show Left Menu Toggle */}
        <AppBar
          position="sticky"
          elevation={0}
          color="inherit"
          sx={{
            zIndex: theme.zIndex.drawer + 1,
            bgcolor: isLight ? "#ffffff" : "#141824",
            borderBottom: `1px solid ${theme.palette.divider}`,
            borderTop: "none",
            borderLeft: "none",
            borderRight: "none",
          }}
        >
          <Toolbar
            variant="dense"
            sx={{
              minHeight: "52px !important",
              px: { xs: 1.5, sm: 2.2 },
              justifyContent: "space-between",
              gap: 1.5,
            }}
          >
            {/* Left: Hide/Show Menu Toggle + Brand */}
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
              <IconButton
                size="small"
                color="inherit"
                edge="start"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu drawer"
                sx={{
                  display: { md: "none" },
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 1.5,
                }}
              >
                <MenuIcon fontSize="small" />
              </IconButton>

              <Tooltip title={sidebarOpen ? "Hide left menu bar" : "Show left menu bar"}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleToggleSidebar}
                  startIcon={sidebarOpen ? <MenuOpenIcon sx={{ fontSize: 17 }} /> : <MenuIcon sx={{ fontSize: 17 }} />}
                  sx={{
                    display: { xs: "none", md: "inline-flex" },
                    height: 32,
                    px: 1.25,
                    fontSize: "0.76rem",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                    borderColor: theme.palette.divider,
                    color: "text.primary",
                    bgcolor: isLight ? "#f5f7fa" : "#0f111a",
                    "&:hover": {
                      borderColor: "primary.main",
                      color: "primary.main",
                      bgcolor: isLight ? "rgba(56,116,255,0.06)" : "rgba(92,142,255,0.12)",
                    },
                  }}
                >
                  {sidebarOpen ? "Hide Menu" : "Show Menu"}
                </Button>
              </Tooltip>

              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                onClick={() => setTab(0)}
                sx={{ cursor: "pointer", flexShrink: 0 }}
              >
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: 1.5,
                    background: "linear-gradient(135deg, #3874ff 0%, #0097eb 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <LockOutlinedIcon sx={{ color: "#fff", fontSize: 16 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="subtitle1"
                    noWrap
                    sx={{ fontSize: "0.94rem", fontWeight: 800, lineHeight: 1.15 }}
                  >
                    CloudSecOps 360
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    noWrap
                    sx={{ fontSize: "0.66rem", display: { xs: "none", sm: "block" }, lineHeight: 1.1 }}
                  >
                    Enterprise Trust &amp; Certificate Control Plane
                  </Typography>
                </Box>
              </Stack>
            </Stack>

            {/* Right Slim Controls */}
            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
              <Autocomplete
                size="small"
                options={certificates}
                getOptionLabel={(opt) => `${opt.common_name} (${opt.cloud_provider})`}
                onChange={(_, val) => {
                  if (val) setSelectedCertId(val.id);
                }}
                sx={{ width: { xs: 140, sm: 210, lg: 250 }, display: { xs: "none", sm: "block" } }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    placeholder="Search certificates, SANs, domains, or CAs..."
                    sx={{
                      "& .MuiOutlinedInput-root": {
                        height: 30,
                        bgcolor: isLight ? "#f5f7fa" : "#0f111a",
                        borderRadius: 9999,
                        fontSize: "0.78rem",
                        py: "0 !important",
                      },
                    }}
                    slotProps={{
                      input: {
                        ...params.InputProps,
                        startAdornment: (
                          <>
                            <SearchIcon sx={{ fontSize: 15, mr: 0.6, color: "text.secondary" }} />
                            {params.InputProps.startAdornment}
                          </>
                        ),
                      },
                    }}
                  />
                )}
              />

              <Box
                sx={{
                  px: 1,
                  py: 0.1,
                  borderRadius: 9999,
                  border: `1px solid ${theme.palette.divider}`,
                  bgcolor: isLight ? "#f5f7fa" : "#0f111a",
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
                    <Typography variant="caption" fontWeight={700} sx={{ fontSize: "0.72rem" }}>
                      Demo Data: {settings?.mock_data_enabled ?? true ? "ON" : "OFF"}
                    </Typography>
                  }
                />
              </Box>

              <Tooltip title="Critical & High Alerts">
                <IconButton
                  size="small"
                  onClick={(e) => setNotifAnchor(e.currentTarget)}
                  sx={{ width: 30, height: 30, border: `1px solid ${theme.palette.divider}` }}
                >
                  <Badge badgeContent={openAlerts.length} color="error" max={99}>
                    <NotificationsNoneIcon sx={{ fontSize: 17 }} />
                  </Badge>
                </IconButton>
              </Tooltip>

              <Tooltip title={`Switch to ${themeMode === "light" ? "Dark" : "Light"} Theme`}>
                <IconButton
                  size="small"
                  onClick={handleToggleTheme}
                  sx={{ width: 30, height: 30, border: `1px solid ${theme.palette.divider}` }}
                >
                  {themeMode === "light" ? (
                    <DarkModeOutlinedIcon sx={{ fontSize: 16 }} />
                  ) : (
                    <LightModeOutlinedIcon sx={{ fontSize: 16 }} />
                  )}
                </IconButton>
              </Tooltip>

              <Tooltip title="Refresh Telemetry">
                <IconButton
                  onClick={loadAll}
                  size="small"
                  sx={{ width: 30, height: 30, border: `1px solid ${theme.palette.divider}`, color: "primary.main" }}
                >
                  <RefreshIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>

              <Button
                size="small"
                variant={settings?.azure_auth_enabled ? "outlined" : "contained"}
                color={settings?.azure_auth_enabled ? "success" : "primary"}
                startIcon={
                  settings?.azure_auth_enabled ? (
                    <CloudDoneIcon sx={{ fontSize: 15 }} />
                  ) : (
                    <VpnKeyIcon sx={{ fontSize: 15 }} />
                  )
                }
                onClick={() => setAzureModalOpen(true)}
                sx={{
                  height: 30,
                  px: 1.4,
                  fontSize: "0.76rem",
                  borderRadius: 9999,
                  whiteSpace: "nowrap",
                }}
              >
                {settings?.azure_auth_enabled
                  ? settings.azure_principal_name || "Azure"
                  : "Azure Sign-In"}
              </Button>
            </Stack>
          </Toolbar>
        </AppBar>

        <MobileNavDrawer
          activeTab={tab}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onSelectTab={(t) => setTab(t)}
          counts={navCounts}
        />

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
                    borderRadius: 1.5,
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

        {/* Left Sidebar + Main Workspace Flex Body */}
        <Box sx={{ display: "flex", flex: 1, minWidth: 0, alignItems: "flex-start" }}>
          <LeftSidebarNav
            open={sidebarOpen}
            activeTab={tab}
            onSelectTab={(t) => setTab(t)}
            onHide={handleToggleSidebar}
            counts={navCounts}
            settings={settings}
            azureSyncing={azureSyncing}
            onOpenAzureAuth={() => setAzureModalOpen(true)}
            onForceSync={handleForceSync}
          />

          {/* Main Phoenix Content Area */}
          <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
            <Container maxWidth="xl" sx={{ mt: 3, pb: 10 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={1.5}
            sx={{ mb: 2.8 }}
          >
            <Box>
              <Breadcrumbs
                separator={<NavigateNextIcon sx={{ fontSize: 15 }} />}
                sx={{ mb: 0.3, "& .MuiBreadcrumbs-li": { fontSize: "0.76rem" } }}
              >
                <Typography variant="caption" color="text.secondary">
                  CloudSecOps 360
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  CLM
                </Typography>
                <Typography variant="caption" color="primary.main" fontWeight={700}>
                  {getTabTitle(tab)}
                </Typography>
              </Breadcrumbs>
              <Typography variant="h5">{getTabTitle(tab)}</Typography>
            </Box>

            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Chip
                size="small"
                icon={<ShieldOutlinedIcon sx={{ fontSize: 14 }} />}
                label="Zero-Key Custody"
                variant="outlined"
                color="primary"
              />
              <Chip
                size="small"
                label={settings?.mock_data_enabled ? "Hybrid Telemetry Scope" : "Live Cloud Telemetry"}
                color={settings?.mock_data_enabled ? "default" : "success"}
                variant="outlined"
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
            !settings.azure_auth_enabled &&
            overview &&
            overview.total_certificates === 0 && (
              <Alert
                severity="warning"
                sx={{ mb: 2.5 }}
                action={
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => setAzureModalOpen(true)}
                      sx={{ whiteSpace: "nowrap" }}
                    >
                      Authenticate Azure Portal
                    </Button>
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
                <strong>Mock Data is Disabled.</strong> No live certificates are loaded yet.
                Authenticate with Azure Portal (Microsoft Entra ID) to load your live Azure
                inventory, or scan a live TLS endpoint in Cloud Discovery.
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
        </Box>

        {/* Bottom-Left Force Sync Dock when sidebar is hidden or on mobile */}
        <Box sx={{ display: sidebarOpen ? { xs: "block", md: "none" } : "block" }}>
          <BottomLeftSyncDock
            settings={settings}
            azureSyncing={azureSyncing}
            onOpenAzureAuth={() => setAzureModalOpen(true)}
            onForceSync={handleForceSync}
          />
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
