import React, { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Grid2 as Grid,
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
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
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
          >
            Re-Evaluate Expiry & Health Rules
          </Button>
        </Stack>

        <Grid container spacing={1.5}>
          {thresholds.map((t) => (
            <Grid key={t.days} size={{ xs: 12, sm: 6, md: 3, lg: 12 / 7 }}>
              <Paper sx={{ p: 1.5, bgcolor: "background.default" }}>
                <Chip size="small" label={t.severity} color={severityColor(t.severity)} sx={{ mb: 0.8 }} />
                <Typography variant="h6">
                  {t.days === 0 ? "Expired" : `${t.days} Days`}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                  {t.action}
                </Typography>
                <Typography variant="caption" color="primary">
                  {t.channels.join(" · ")}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
          <Typography variant="h6">Active Expiry & Operational Alerts ({filtered.length})</Typography>
          <Stack direction="row" spacing={1.5}>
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

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Severity</TableCell>
              <TableCell>Certificate</TableCell>
              <TableCell>Alert & Reason</TableCell>
              <TableCell>Recommended Action</TableCell>
              <TableCell>Channels</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((a) => (
              <TableRow key={a.id} hover>
                <TableCell>
                  <Chip size="small" label={a.severity} color={severityColor(a.severity)} />
                </TableCell>
                <TableCell
                  sx={{ cursor: "pointer" }}
                  onClick={() => onSelectCert(a.certificate_id)}
                >
                  <Typography variant="body2" fontWeight={600} color="primary">
                    {a.common_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {a.cloud_provider} · {a.days_remaining !== null && a.days_remaining !== undefined ? `${a.days_remaining}d left` : ""}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>{a.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{a.message}</Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{a.recommended_action}</Typography>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                    {a.channels_notified.map((ch) => (
                      <Chip key={ch} size="small" label={ch} variant="outlined" />
                    ))}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={a.status}
                    color={a.status === "open" ? "warning" : a.status === "resolved" ? "success" : "info"}
                  />
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    {a.status === "open" && (
                      <Button size="small" startIcon={<CheckIcon />} onClick={() => handleAck(a.id)}>
                        Ack
                      </Button>
                    )}
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<AutorenewIcon />}
                      onClick={() => handleQuickRenew(a.certificate_id)}
                    >
                      Renew
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
};
