import React from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import SecurityIcon from "@mui/icons-material/Security";
import CloudSyncIcon from "@mui/icons-material/CloudSync";
import HubIcon from "@mui/icons-material/Hub";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import GavelIcon from "@mui/icons-material/Gavel";
import HistoryIcon from "@mui/icons-material/History";
import AutoModeIcon from "@mui/icons-material/AutoMode";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import SyncIcon from "@mui/icons-material/Sync";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import { PlatformSettings } from "../types";

export const SIDEBAR_WIDTH = 256;

export interface NavItemDef {
  tabIndex: number;
  label: string;
  icon: React.ReactNode;
}

export const NAV_GROUPS: Array<{ title: string; items: NavItemDef[] }> = [
  {
    title: "Home",
    items: [{ tabIndex: 0, label: "Overview", icon: <DashboardIcon sx={{ fontSize: 18 }} /> }],
  },
  {
    title: "Inventory",
    items: [
      { tabIndex: 1, label: "Certificate Inventory", icon: <Inventory2Icon sx={{ fontSize: 18 }} /> },
      { tabIndex: 4, label: "Cloud Discovery", icon: <CloudSyncIcon sx={{ fontSize: 18 }} /> },
      { tabIndex: 5, label: "Application Mapping", icon: <HubIcon sx={{ fontSize: 18 }} /> },
    ],
  },
  {
    title: "Security",
    items: [
      { tabIndex: 2, label: "Expiry Management", icon: <EventBusyIcon sx={{ fontSize: 18 }} /> },
      { tabIndex: 3, label: "Security Assessment", icon: <SecurityIcon sx={{ fontSize: 18 }} /> },
    ],
  },
  {
    title: "Automation",
    items: [
      { tabIndex: 10, label: "Automations", icon: <AutoModeIcon sx={{ fontSize: 18 }} /> },
      { tabIndex: 6, label: "Renewal Automation", icon: <AutorenewIcon sx={{ fontSize: 18 }} /> },
      { tabIndex: 7, label: "Certificate Authorities", icon: <AccountBalanceIcon sx={{ fontSize: 18 }} /> },
      { tabIndex: 8, label: "Compliance", icon: <GavelIcon sx={{ fontSize: 18 }} /> },
      { tabIndex: 9, label: "Audit History", icon: <HistoryIcon sx={{ fontSize: 18 }} /> },
    ],
  },
];

export function getTabTitle(tabIndex: number): string {
  for (const g of NAV_GROUPS) {
    const found = g.items.find((i) => i.tabIndex === tabIndex);
    if (found) return found.label;
  }
  return "Overview";
}

export interface NavCounts {
  certs: number;
  openAlerts: number;
  openFindings: number;
  pendingRenewals: number;
}

function getBadgeForTab(
  tabIndex: number,
  counts: NavCounts
): { count: number; color: "default" | "error" | "warning" | "info" } | null {
  if (tabIndex === 1) return { count: counts.certs, color: "info" };
  if (tabIndex === 2 && counts.openAlerts > 0) return { count: counts.openAlerts, color: "error" };
  if (tabIndex === 3 && counts.openFindings > 0) return { count: counts.openFindings, color: "warning" };
  if (tabIndex === 6 && counts.pendingRenewals > 0) return { count: counts.pendingRenewals, color: "warning" };
  return null;
}

interface LeftSidebarProps {
  open: boolean;
  activeTab: number;
  onSelectTab: (tab: number) => void;
  onHide: () => void;
  counts: NavCounts;
  settings: PlatformSettings | null;
  azureSyncing: boolean;
  onOpenAzureAuth: () => void;
  onForceSync: () => void;
}

export const LeftSidebarNav: React.FC<LeftSidebarProps> = ({
  open,
  activeTab,
  onSelectTab,
  onHide,
  counts,
  settings,
  azureSyncing,
  onOpenAzureAuth,
  onForceSync,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";

  return (
    <Box
      component="aside"
      aria-label="Primary sidebar navigation"
      sx={{
        display: { xs: "none", md: "flex" },
        flexDirection: "column",
        width: open ? SIDEBAR_WIDTH : 0,
        minWidth: open ? SIDEBAR_WIDTH : 0,
        flexShrink: 0,
        overflow: "hidden",
        bgcolor: isLight ? "#ffffff" : "#141824",
        borderRight: open ? `1px solid ${theme.palette.divider}` : "none",
        position: "sticky",
        top: 52,
        height: "calc(100vh - 52px)",
        transition: "width 0.24s cubic-bezier(0.22, 1, 0.36, 1), min-width 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <Box
        sx={{
          width: SIDEBAR_WIDTH,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Top Sidebar Header Bar */}
        <Box
          sx={{
            px: 1.75,
            py: 1.15,
            borderBottom: `1px solid ${theme.palette.divider}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
            <Typography
              variant="caption"
              fontWeight={800}
              color="text.secondary"
              noWrap
              sx={{ letterSpacing: "0.08em", textTransform: "uppercase", fontSize: "0.68rem" }}
            >
              Control Plane
            </Typography>
            <Chip
              size="small"
              label="PKI"
              color="primary"
              variant="outlined"
              sx={{ height: 18, fontSize: "0.64rem", fontWeight: 700 }}
            />
          </Stack>
          <Tooltip title="Hide Menu Bar">
            <IconButton
              size="small"
              onClick={onHide}
              aria-label="Hide menu bar"
              sx={{
                width: 26,
                height: 26,
                borderRadius: 1.2,
                border: `1px solid ${theme.palette.divider}`,
                color: "text.secondary",
                "&:hover": { color: "primary.main", borderColor: "primary.main" },
              }}
            >
              <ChevronLeftIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Scrollable Nav Items */}
        <Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", px: 1.25, py: 1.25 }}>
          {NAV_GROUPS.map((group) => (
            <Box key={group.title} sx={{ mb: 1.6 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                sx={{
                  px: 1.25,
                  mb: 0.55,
                  fontSize: "0.66rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                {group.title}
              </Typography>

              <List disablePadding>
                {group.items.map((item) => {
                  const selected = activeTab === item.tabIndex;
                  const badge = getBadgeForTab(item.tabIndex, counts);
                  return (
                    <ListItemButton
                      key={item.tabIndex}
                      selected={selected}
                      onClick={() => onSelectTab(item.tabIndex)}
                      sx={{
                        borderRadius: 1.5,
                        px: 1.25,
                        py: 0.72,
                        mb: 0.3,
                        gap: 1.1,
                        minHeight: 36,
                        position: "relative",
                        borderLeft: selected ? "3px solid #3874ff" : "3px solid transparent",
                        bgcolor: selected
                          ? isLight
                            ? "rgba(56, 116, 255, 0.09)"
                            : "rgba(92, 142, 255, 0.16)"
                          : "transparent",
                        transition: "background-color 0.16s ease, transform 0.16s ease",
                        "&:hover": {
                          bgcolor: isLight ? "#eff2f6" : "rgba(255,255,255,0.06)",
                          transform: "translateX(2px)",
                        },
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 20,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: selected ? "primary.main" : "text.secondary",
                        }}
                      >
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        sx={{ m: 0, minWidth: 0, flex: 1 }}
                        primaryTypographyProps={{
                          noWrap: true,
                          fontSize: "0.82rem",
                          lineHeight: 1.35,
                          fontWeight: selected ? 700 : 500,
                          color: selected ? "primary.main" : "text.primary",
                        }}
                      />
                      {badge && (
                        <Chip
                          size="small"
                          label={badge.count}
                          color={badge.color}
                          sx={{
                            height: 19,
                            minWidth: 26,
                            flexShrink: 0,
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            "& .MuiChip-label": { px: 0.75 },
                          }}
                        />
                      )}
                    </ListItemButton>
                  );
                })}
              </List>
            </Box>
          ))}
        </Box>

        {/* Bottom-Left Sync & Azure Footer Inside Sidebar */}
        <Box
          sx={{
            p: 1.4,
            borderTop: `1px solid ${theme.palette.divider}`,
            bgcolor: isLight ? "#f5f7fa" : "#0f111a",
          }}
        >
          <Stack spacing={1}>
            <Tooltip
              title={
                settings?.azure_auth_enabled
                  ? `Azure Connected: ${settings.azure_principal_name}`
                  : "Click to sign in with Azure Portal"
              }
            >
              <Stack
                direction="row"
                spacing={0.9}
                alignItems="center"
                onClick={onOpenAzureAuth}
                sx={{
                  cursor: "pointer",
                  px: 1,
                  py: 0.6,
                  borderRadius: 1.5,
                  bgcolor: isLight ? "#ffffff" : "#141824",
                  border: `1px solid ${theme.palette.divider}`,
                  "&:hover": { borderColor: "primary.main" },
                }}
              >
                {settings?.azure_auth_enabled ? (
                  <CloudDoneIcon sx={{ fontSize: 16, color: "success.main", flexShrink: 0 }} />
                ) : (
                  <VpnKeyIcon sx={{ fontSize: 16, color: "primary.main", flexShrink: 0 }} />
                )}
                <Typography variant="caption" fontWeight={700} noWrap sx={{ flex: 1, minWidth: 0 }}>
                  {settings?.azure_auth_enabled
                    ? settings.azure_principal_name || "Azure Connected"
                    : "Azure Portal Sign-In"}
                </Typography>
              </Stack>
            </Tooltip>

            <Button
              fullWidth
              size="small"
              variant="outlined"
              color="primary"
              disabled={azureSyncing}
              onClick={onForceSync}
              startIcon={azureSyncing ? <CircularProgress size={13} /> : <SyncIcon sx={{ fontSize: 15 }} />}
              sx={{ py: 0.55, fontSize: "0.76rem", fontWeight: 700, whiteSpace: "nowrap" }}
            >
              {azureSyncing
                ? "Syncing..."
                : settings?.azure_auth_enabled
                ? "Force Sync Azure"
                : "Force Sync Sources"}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
};

interface MobileDrawerProps {
  activeTab: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: number) => void;
  counts: NavCounts;
}

export const MobileNavDrawer: React.FC<MobileDrawerProps> = ({
  activeTab,
  mobileOpen,
  onCloseMobile,
  onSelectTab,
  counts,
}) => {
  return (
    <Drawer
      variant="temporary"
      open={mobileOpen}
      onClose={onCloseMobile}
      ModalProps={{ keepMounted: true }}
      sx={{
        display: { xs: "block", md: "none" },
        "& .MuiDrawer-paper": { width: 268, boxSizing: "border-box" },
      }}
    >
      <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1.2 }}>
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
          <LockOutlinedIcon sx={{ color: "#fff", fontSize: 17 }} />
        </Box>
        <Typography variant="subtitle1" noWrap>
          CloudSecOps 360
        </Typography>
      </Box>
      <Divider />
      <Box sx={{ p: 1.4, overflowY: "auto" }}>
        {NAV_GROUPS.map((g) => (
          <Box key={g.title} sx={{ mb: 1.8 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
              sx={{
                px: 1.2,
                mb: 0.6,
                fontSize: "0.66rem",
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {g.title}
            </Typography>
            <List disablePadding>
              {g.items.map((item) => {
                const selected = activeTab === item.tabIndex;
                const badge = getBadgeForTab(item.tabIndex, counts);
                return (
                  <ListItemButton
                    key={item.tabIndex}
                    selected={selected}
                    onClick={() => {
                      onSelectTab(item.tabIndex);
                      onCloseMobile();
                    }}
                    sx={{ borderRadius: 1.5, py: 0.75, px: 1.2, mb: 0.3, gap: 1.1 }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 20,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: selected ? "primary.main" : "text.secondary",
                      }}
                    >
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      sx={{ m: 0, minWidth: 0, flex: 1 }}
                      primaryTypographyProps={{
                        noWrap: true,
                        fontSize: "0.82rem",
                        fontWeight: selected ? 700 : 500,
                        color: selected ? "primary.main" : "text.primary",
                      }}
                    />
                    {badge && (
                      <Chip
                        size="small"
                        label={badge.count}
                        color={badge.color}
                        sx={{ height: 19, minWidth: 26, flexShrink: 0, fontSize: "0.68rem" }}
                      />
                    )}
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        ))}
      </Box>
    </Drawer>
  );
};

interface BottomLeftSyncProps {
  settings: PlatformSettings | null;
  azureSyncing: boolean;
  onOpenAzureAuth: () => void;
  onForceSync: () => void;
}

export const BottomLeftSyncDock: React.FC<BottomLeftSyncProps> = ({
  settings,
  azureSyncing,
  onOpenAzureAuth,
  onForceSync,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";

  return (
    <Paper
      elevation={0}
      sx={{
        position: "fixed",
        bottom: 16,
        left: 16,
        zIndex: 1200,
        px: 1.4,
        py: 0.8,
        borderRadius: 2,
        bgcolor: isLight ? "rgba(255,255,255,0.95)" : "rgba(20,24,36,0.95)",
        backdropFilter: "blur(10px)",
        boxShadow: isLight
          ? "0 8px 24px rgba(20,24,36,0.1)"
          : "0 10px 28px rgba(0,0,0,0.45)",
      }}
    >
      <Stack direction="row" spacing={1.2} alignItems="center">
        <Tooltip
          title={
            settings?.azure_auth_enabled
              ? `Azure Connected: ${settings.azure_principal_name}`
              : "Click to sign in with Azure Portal"
          }
        >
          <Stack
            direction="row"
            spacing={0.8}
            alignItems="center"
            onClick={onOpenAzureAuth}
            sx={{ cursor: "pointer" }}
          >
            {settings?.azure_auth_enabled ? (
              <CloudDoneIcon sx={{ fontSize: 17, color: "success.main" }} />
            ) : (
              <VpnKeyIcon sx={{ fontSize: 17, color: "primary.main" }} />
            )}
            <Typography variant="caption" fontWeight={700} noWrap sx={{ maxWidth: 165 }}>
              {settings?.azure_auth_enabled
                ? settings.azure_principal_name || "Azure Connected"
                : "Azure Sign-In"}
            </Typography>
          </Stack>
        </Tooltip>

        <Divider orientation="vertical" flexItem />

        <Button
          size="small"
          variant="outlined"
          color="primary"
          disabled={azureSyncing}
          onClick={onForceSync}
          startIcon={azureSyncing ? <CircularProgress size={13} /> : <SyncIcon sx={{ fontSize: 15 }} />}
          sx={{ py: 0.25, px: 1.1, minHeight: 26, fontSize: "0.74rem", whiteSpace: "nowrap" }}
        >
          {azureSyncing
            ? "Syncing..."
            : settings?.azure_auth_enabled
            ? "Force Sync Azure"
            : "Force Sync"}
        </Button>
      </Stack>
    </Paper>
  );
};
