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
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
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
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import AutoModeIcon from "@mui/icons-material/AutoMode";
import SyncIcon from "@mui/icons-material/Sync";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { PlatformSettings } from "../types";

export const DRAWER_WIDTH = 264;
export const MINI_DRAWER_WIDTH = 76;

export interface NavItemDef {
  tabIndex: number;
  label: string;
  icon: React.ReactNode;
}

export const NAV_GROUPS: Array<{ title: string; items: NavItemDef[] }> = [
  {
    title: "Home",
    items: [
      { tabIndex: 0, label: "Overview", icon: <DashboardIcon fontSize="small" /> },
      { tabIndex: 1, label: "Certificate Inventory", icon: <Inventory2Icon fontSize="small" /> },
      { tabIndex: 4, label: "Cloud Discovery", icon: <CloudSyncIcon fontSize="small" /> },
      { tabIndex: 5, label: "Application Mapping", icon: <HubIcon fontSize="small" /> },
    ],
  },
  {
    title: "Security & Alerts",
    items: [
      { tabIndex: 2, label: "Expiry Management", icon: <EventBusyIcon fontSize="small" /> },
      { tabIndex: 3, label: "Security Assessment", icon: <SecurityIcon fontSize="small" /> },
    ],
  },
  {
    title: "Automation & Governance",
    items: [
      { tabIndex: 10, label: "Automations", icon: <AutoModeIcon fontSize="small" /> },
      { tabIndex: 6, label: "Renewal Automation", icon: <AutorenewIcon fontSize="small" /> },
      { tabIndex: 7, label: "Certificate Authorities", icon: <AccountBalanceIcon fontSize="small" /> },
      { tabIndex: 8, label: "Compliance", icon: <GavelIcon fontSize="small" /> },
      { tabIndex: 9, label: "Audit History", icon: <HistoryIcon fontSize="small" /> },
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

interface Props {
  activeTab: number;
  mobileOpen: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelectTab: (tab: number) => void;
  counts: {
    certs: number;
    openAlerts: number;
    openFindings: number;
    pendingRenewals: number;
  };
  settings: PlatformSettings | null;
  azureSyncing: boolean;
  onOpenAzureAuth: () => void;
  onForceSync: () => void;
}

export const SidebarNav: React.FC<Props> = ({
  activeTab,
  mobileOpen,
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  onSelectTab,
  counts,
  settings,
  azureSyncing,
  onOpenAzureAuth,
  onForceSync,
}) => {
  const theme = useTheme();
  const isLight = theme.palette.mode === "light";
  const drawerWidth = collapsed ? MINI_DRAWER_WIDTH : DRAWER_WIDTH;

  const getBadge = (
    tabIndex: number
  ): { count: number; color: "default" | "error" | "warning" | "info" } | null => {
    if (tabIndex === 1) return { count: counts.certs, color: "info" };
    if (tabIndex === 2 && counts.openAlerts > 0) return { count: counts.openAlerts, color: "error" };
    if (tabIndex === 3 && counts.openFindings > 0) return { count: counts.openFindings, color: "warning" };
    if (tabIndex === 6 && counts.pendingRenewals > 0) return { count: counts.pendingRenewals, color: "warning" };
    return null;
  };

  const renderContent = (mini: boolean) => (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: isLight ? "#ffffff" : "#111827",
        borderRight: `1px solid ${theme.palette.divider}`,
      }}
    >
      <Box
        sx={{
          height: 64,
          px: mini ? 1.5 : 2.2,
          display: "flex",
          alignItems: "center",
          justifyContent: mini ? "center" : "space-between",
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={1.3} alignItems="center" sx={{ minWidth: 0 }}>
          <Box
            className="clm-float-slow"
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2.2,
              background: "linear-gradient(135deg, #5d87ff 0%, #49beff 100%)",
              boxShadow: "0 4px 12px rgba(93, 135, 255, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              position: "relative",
            }}
          >
            <LockOutlinedIcon sx={{ color: "#fff", fontSize: 19 }} />
            <Box
              className="clm-pulse-dot"
              sx={{
                position: "absolute",
                top: -2,
                right: -2,
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: "#13deb9",
                border: "2px solid #fff",
              }}
            />
          </Box>
          {!mini && (
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ lineHeight: 1.1, fontSize: "0.96rem" }} noWrap>
                CloudSecOps 360
              </Typography>
              <Typography variant="caption" color="primary.main" fontWeight={700} noWrap>
                TailwindAdmin CLM
              </Typography>
            </Box>
          )}
        </Stack>

        {!mini && (
          <Tooltip title="Collapse Sidebar">
            <IconButton
              size="small"
              onClick={onToggleCollapse}
              sx={{ display: { xs: "none", md: "inline-flex" }, color: "text.secondary" }}
            >
              <MenuOpenIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {mini && (
        <Box sx={{ display: "flex", justifyContent: "center", pb: 1 }}>
          <Tooltip title="Expand Sidebar">
            <IconButton size="small" onClick={onToggleCollapse}>
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <Divider />

      <Box sx={{ flex: 1, overflowY: "auto", px: mini ? 1 : 1.5, py: 2 }}>
        {NAV_GROUPS.map((group) => (
          <Box key={group.title} sx={{ mb: 2.2 }}>
            {!mini && (
              <Typography
                variant="subtitle2"
                color="text.secondary"
                sx={{ px: 1.4, mb: 0.7, fontSize: "0.66rem" }}
              >
                {group.title}
              </Typography>
            )}
            <List disablePadding>
              {group.items.map((item) => {
                const selected = activeTab === item.tabIndex;
                const badge = getBadge(item.tabIndex);
                const btn = (
                  <ListItemButton
                    key={item.tabIndex}
                    selected={selected}
                    onClick={() => {
                      onSelectTab(item.tabIndex);
                      onCloseMobile();
                    }}
                    sx={{
                      borderRadius: 2,
                      mb: 0.45,
                      py: 0.9,
                      px: mini ? 1 : 1.4,
                      justifyContent: mini ? "center" : "flex-start",
                      background: selected
                        ? isLight
                          ? "#5d87ff !important"
                          : "linear-gradient(135deg, #5d87ff 0%, #49beff 100%) !important"
                        : "transparent",
                      boxShadow: selected ? "0 6px 14px rgba(93, 135, 255, 0.25)" : "none",
                      transition: "all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)",
                      "&:hover": {
                        transform: selected ? "none" : mini ? "scale(1.06)" : "translateX(4px)",
                        bgcolor: selected
                          ? undefined
                          : isLight
                          ? "#ecf2ff"
                          : "rgba(93, 135, 255, 0.12)",
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: mini ? 0 : 32,
                        color: selected ? "#ffffff" : "text.secondary",
                        justifyContent: "center",
                      }}
                    >
                      {item.icon}
                    </ListItemIcon>
                    {!mini && (
                      <>
                        <ListItemText
                          primary={item.label}
                          primaryTypographyProps={{
                            fontSize: "0.84rem",
                            fontWeight: selected ? 700 : 500,
                            color: selected ? "#ffffff" : "text.primary",
                          }}
                        />
                        {badge && (
                          <Chip
                            size="small"
                            label={badge.count}
                            color={selected ? "default" : badge.color}
                            sx={{
                              height: 20,
                              fontSize: "0.69rem",
                              minWidth: 26,
                              ...(selected
                                ? {
                                    bgcolor: "rgba(255,255,255,0.24)",
                                    color: "#ffffff",
                                  }
                                : {}),
                            }}
                          />
                        )}
                      </>
                    )}
                  </ListItemButton>
                );
                return mini ? (
                  <Tooltip key={item.tabIndex} title={item.label} placement="right">
                    {btn}
                  </Tooltip>
                ) : (
                  btn
                );
              })}
            </List>
          </Box>
        ))}
      </Box>

      <Divider />

      <Box sx={{ p: mini ? 1 : 1.6 }}>
        <Stack spacing={1}>
          <Tooltip
            title={
              settings?.azure_auth_enabled
                ? `Connected: ${settings.azure_principal_name}`
                : "Connect Azure Portal"
            }
            placement="right"
          >
            <Box
              className="clm-hover-card"
              onClick={onOpenAzureAuth}
              sx={{
                p: mini ? 1 : 1.4,
                borderRadius: 2.5,
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                alignItems: mini ? "center" : "flex-start",
                border: "1px solid",
                borderColor: settings?.azure_auth_enabled
                  ? "success.main"
                  : isLight
                  ? "#dbe4ff"
                  : "rgba(93, 135, 255, 0.35)",
                bgcolor: settings?.azure_auth_enabled
                  ? isLight
                    ? "#e6fffa"
                    : "rgba(19, 222, 185, 0.1)"
                  : isLight
                  ? "#ecf2ff"
                  : "rgba(93, 135, 255, 0.1)",
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                {settings?.azure_auth_enabled ? (
                  <CloudDoneIcon fontSize="small" color="success" />
                ) : (
                  <VpnKeyIcon fontSize="small" color="primary" />
                )}
                {!mini && (
                  <Typography
                    variant="caption"
                    fontWeight={700}
                    color={settings?.azure_auth_enabled ? "success.dark" : "primary.main"}
                  >
                    {settings?.azure_auth_enabled ? "Azure Connected" : "Azure Portal Sign-In"}
                  </Typography>
                )}
              </Stack>
              {!mini && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  noWrap
                  sx={{ mt: 0.3, width: "100%" }}
                >
                  {settings?.azure_auth_enabled
                    ? settings.azure_principal_name || "Authenticated Session"
                    : "Sync live cloud certs"}
                </Typography>
              )}
            </Box>
          </Tooltip>

          {mini ? (
            <Tooltip
              title={
                settings?.azure_auth_enabled
                  ? "Force Sync Azure"
                  : "Force Sync Discovery"
              }
              placement="right"
            >
              <IconButton
                size="small"
                color="primary"
                disabled={azureSyncing}
                onClick={onForceSync}
                sx={{
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 2,
                }}
              >
                {azureSyncing ? <CircularProgress size={16} /> : <SyncIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          ) : (
            <Button
              fullWidth
              size="small"
              variant="outlined"
              color="primary"
              disabled={azureSyncing}
              onClick={onForceSync}
              startIcon={azureSyncing ? <CircularProgress size={14} /> : <SyncIcon fontSize="small" />}
              sx={{ justifyContent: "center", whiteSpace: "nowrap" }}
            >
              {azureSyncing
                ? "Force Syncing..."
                : settings?.azure_auth_enabled
                ? "Force Sync Azure"
                : "Force Sync"}
            </Button>
          )}
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box
      component="nav"
      sx={{
        width: { md: drawerWidth },
        flexShrink: { md: 0 },
        transition: "width 0.22s ease",
      }}
    >
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onCloseMobile}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": { width: DRAWER_WIDTH, boxSizing: "border-box", border: "none" },
        }}
      >
        {renderContent(false)}
      </Drawer>
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", md: "block" },
          "& .MuiDrawer-paper": {
            width: drawerWidth,
            boxSizing: "border-box",
            border: "none",
            transition: "width 0.22s ease",
            overflowX: "hidden",
          },
        }}
      >
        {renderContent(collapsed)}
      </Drawer>
    </Box>
  );
};
