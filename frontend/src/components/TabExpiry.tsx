import React, { useState } from "react";
import {
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import CheckIcon from "@mui/icons-material/Check";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import { clmApi } from "../api";
import { AlertItem, ExpiryThreshold } from "../types";
import { severityColor } from "../theme";

interface Props {
  alerts: AlertItem[];
  thresholds: ExpiryThreshold[];
  onSelectCert: (id: number) => void;
  onRefresh: () => void;
}

export const TabExpiry: React.FC<Props> = ({
  alerts,
  thresholds,
  onSelectCert,
  onRefresh,
}) => {
  const [sevFilter, setSevFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("open");

  const filtered = alerts.filter((a) => {
    if (sevFilter !== "All" && a.severity !== sevFilter) return false;
    if (statusFilter !== "All" && a.status !== statusFilter) return false;
    return true;
  });

  const handleEvaluate = async () => {
    await clmApi.evaluateAlerts();
    onRefresh();
  };

  const handleAck = async (id: number) => {
    await clmApi.acknowledgeAlert(id);
    onRefresh();
  };

  const handleQuickRenew = async (certId: number) => {
    await clmApi.initiateRenewal({
      certificate_id: certId,
      requires_human_approval: true,
      notes: "Triggered directly from Expiry Management alert queue",
    });
    onRefresh();
  };

  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={2}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="h6">Configurable Expiry Escalation Policy Matrix</Typography>
            <Typography variant="body2" color="text.secondary">
              Automated multi-stage notifications dispatched to Email, Microsoft Teams, and Slack.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<NotificationsActiveIcon />}
            onClick={handleEvaluate}
            sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
          >
            Re-Evaluate Expiry & Health Rules
          </Button>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              md: "repeat(3, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))",
              xl: "repeat(7, minmax(0, 1fr))",
            },
            gap: 1.5,
          }}
        >
          {thresholds.map((t) => (
            <Paper
              key={t.days}
              className="clm-hover-card"
              sx={{
                p: 1.6,
                height: "100%",
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 1,
                bgcolor: "background.default",
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Chip
                  size="small"
                  label={t.severity}
                  color={severityColor(t.severity)}
                  sx={{ height: 20, fontSize: "0.68rem", mb: 0.9 }}
                />
                <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.2, mb: 0.4 }}>
                  {t.days === 0 ? "Expired" : `${t.days} Days`}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  sx={{ lineHeight: 1.35 }}
                >
                  {t.action}
                </Typography>
              </Box>
              <Typography
                variant="caption"
                color="primary"
                fontWeight={600}
                sx={{
                  fontSize: "0.7rem",
                  lineHeight: 1.35,
                  borderTop: 1,
                  borderColor: "divider",
                  pt: 0.8,
                }}
              >
                {t.channels.join(" · ")}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
        >
          <Typography variant="h6">Active Expiry & Operational Alerts ({filtered.length})</Typography>
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <TextField
              select
              size="small"
              label="Severity"
              value={sevFilter}
              onChange={(e) => setSevFilter(e.target.value)}
              sx={{ minWidth: 140 }}
            >
              {["All", "Critical", "High", "Medium", "Low", "Informational"].map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: 140 }}
            >
              {["All", "open", "acknowledged", "resolved"].map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
          </Stack>
        </Stack>
      </Paper>

      {/* Desktop Fit-to-Width Table (No Horizontal Scroll) */}
      <TableContainer
        component={Paper}
        sx={{ display: { xs: "none", md: "block" }, overflowX: "hidden" }}
      >
        <Table size="small" sx={{ width: "100%", tableLayout: "fixed" }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 122 }}>Severity & Status</TableCell>
              <TableCell sx={{ width: "22%" }}>Certificate</TableCell>
              <TableCell sx={{ width: "42%" }}>Alert & Recommended Action</TableCell>
              <TableCell sx={{ width: 118 }}>Channels</TableCell>
              <TableCell align="right" sx={{ width: 148 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No expiry alerts match the selected filters.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((a) => (
                <TableRow
                  key={a.id}
                  hover
                  sx={{ "& td": { verticalAlign: "top", py: 1.4 } }}
                >
                  <TableCell>
                    <Stack spacing={0.6} alignItems="flex-start">
                      <Chip
                        size="small"
                        label={a.severity}
                        color={severityColor(a.severity)}
                        sx={{ height: 21, fontSize: "0.7rem" }}
                      />
                      <Chip
                        size="small"
                        variant="outlined"
                        label={a.status}
                        color={
                          a.status === "open"
                            ? "warning"
                            : a.status === "resolved"
                            ? "success"
                            : "info"
                        }
                        sx={{ height: 20, fontSize: "0.68rem" }}
                      />
                    </Stack>
                  </TableCell>

                  <TableCell
                    sx={{ cursor: "pointer", overflowWrap: "anywhere" }}
                    onClick={() => onSelectCert(a.certificate_id)}
                  >
                    <Typography variant="body2" fontWeight={700} color="primary" sx={{ lineHeight: 1.3 }}>
                      {a.common_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.3 }}>
                      {a.cloud_provider}
                      {a.days_remaining !== null && a.days_remaining !== undefined
                        ? ` · ${a.days_remaining <= 0 ? "Expired" : `${a.days_remaining}d left`}`
                        : ""}
                    </Typography>
                  </TableCell>

                  <TableCell sx={{ overflowWrap: "break-word" }}>
                    <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.3 }}>
                      {a.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                      sx={{ mt: 0.25, lineHeight: 1.35 }}
                    >
                      {a.message}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="primary.main"
                      display="block"
                      sx={{ mt: 0.45, fontWeight: 600, lineHeight: 1.35 }}
                    >
                      Action: {a.recommended_action}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                      {a.channels_notified.map((ch) => (
                        <Chip
                          key={ch}
                          size="small"
                          label={ch}
                          variant="outlined"
                          sx={{ height: 20, fontSize: "0.68rem" }}
                        />
                      ))}
                    </Stack>
                  </TableCell>

                  <TableCell align="right">
                    <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center">
                      {a.status === "open" && (
                        <Button
                          size="small"
                          startIcon={<CheckIcon sx={{ fontSize: 15 }} />}
                          onClick={() => handleAck(a.id)}
                          sx={{ px: 1, minWidth: 0, whiteSpace: "nowrap", flexShrink: 0 }}
                        >
                          Ack
                        </Button>
                      )}
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<AutorenewIcon sx={{ fontSize: 15 }} />}
                        onClick={() => handleQuickRenew(a.certificate_id)}
                        sx={{ px: 1.1, minWidth: 0, whiteSpace: "nowrap", flexShrink: 0 }}
                      >
                        Renew
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Mobile / Narrow Viewport Card List (Zero Horizontal Scroll) */}
      <Stack spacing={1.5} sx={{ display: { xs: "flex", md: "none" } }}>
        {filtered.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              No expiry alerts match the selected filters.
            </Typography>
          </Paper>
        ) : (
          filtered.map((a) => (
            <Paper key={a.id} className="clm-hover-card" sx={{ p: 2 }}>
              <Stack spacing={1}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap gap={0.8}>
                  <Stack direction="row" spacing={0.8} alignItems="center">
                    <Chip size="small" label={a.severity} color={severityColor(a.severity)} />
                    <Chip
                      size="small"
                      variant="outlined"
                      label={a.status}
                      color={a.status === "open" ? "warning" : a.status === "resolved" ? "success" : "info"}
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {a.cloud_provider}
                    {a.days_remaining !== null && a.days_remaining !== undefined
                      ? ` · ${a.days_remaining <= 0 ? "Expired" : `${a.days_remaining}d left`}`
                      : ""}
                  </Typography>
                </Stack>

                <Box onClick={() => onSelectCert(a.certificate_id)} sx={{ cursor: "pointer" }}>
                  <Typography variant="subtitle2" fontWeight={700} color="primary" sx={{ overflowWrap: "anywhere" }}>
                    {a.common_name}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ mt: 0.25 }}>
                    {a.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {a.message}
                  </Typography>
                  <Typography variant="caption" color="primary.main" display="block" sx={{ mt: 0.4, fontWeight: 600 }}>
                    Action: {a.recommended_action}
                  </Typography>
                </Box>

                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap gap={1} sx={{ pt: 0.5 }}>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                    {a.channels_notified.map((ch) => (
                      <Chip key={ch} size="small" label={ch} variant="outlined" sx={{ height: 20, fontSize: "0.68rem" }} />
                    ))}
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    {a.status === "open" && (
                      <Button size="small" startIcon={<CheckIcon />} onClick={() => handleAck(a.id)} sx={{ whiteSpace: "nowrap" }}>
                        Ack
                      </Button>
                    )}
                    <Button size="small" variant="outlined" startIcon={<AutorenewIcon />} onClick={() => handleQuickRenew(a.certificate_id)} sx={{ whiteSpace: "nowrap" }}>
                      Renew
                    </Button>
                  </Stack>
                </Stack>
              </Stack>
            </Paper>
          ))
        )}
      </Stack>
    </Stack>
  );
};
