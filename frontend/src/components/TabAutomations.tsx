import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid2 as Grid,
  Paper,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import RadarIcon from "@mui/icons-material/Radar";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import GppBadIcon from "@mui/icons-material/GppBad";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import { clmApi } from "../api";
import {
  AutomationRule,
  AutomationRun,
  IssuerValidityRecord,
  NotificationDispatch,
  RenewalTicket,
} from "../types";
import { providerColor, severityColor } from "../theme";

interface Props {
  rules: AutomationRule[];
  runs: AutomationRun[];
  tickets: RenewalTicket[];
  notifications: NotificationDispatch[];
  issuerValidity: IssuerValidityRecord[];
  onSelectCert: (id: number) => void;
  onRefresh: () => void;
}

function capabilityIcon(cap: string) {
  switch (cap) {
    case "discover_ssl":
      return <RadarIcon color="primary" />;
    case "monitor_expiry":
      return <EventBusyIcon color="warning" />;
    case "identify_invalid":
      return <GppBadIcon color="error" />;
    case "track_issuer_validity":
      return <VerifiedUserIcon color="info" />;
    case "send_notifications":
      return <MarkEmailReadIcon color="secondary" />;
    case "create_tickets":
      return <ConfirmationNumberIcon color="warning" />;
    case "automate_approved_renewals":
      return <AutorenewIcon color="success" />;
    case "verify_post_renewal":
      return <FactCheckIcon color="success" />;
    default:
      return <PlayArrowIcon color="primary" />;
  }
}

export const TabAutomations: React.FC<Props> = ({
  rules,
  runs,
  tickets,
  notifications,
  issuerValidity,
  onSelectCert,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState(0);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const handleRunAll = async () => {
    setBusyKey("all");
    try {
      const executed = await clmApi.runAllAutomations();
      setBanner(
        `Full 8-stage automation pipeline completed (${executed.length} job(s) executed).`
      );
      onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunRule = async (rule: AutomationRule) => {
    setBusyKey(rule.rule_code);
    try {
      const res = await clmApi.runAutomationRule(rule.id);
      setBanner(`[${rule.name}] ${res.summary}`);
      onRefresh();
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleRule = async (rule: AutomationRule) => {
    await clmApi.updateAutomationRule(rule.id, { enabled: !rule.enabled });
    onRefresh();
  };

  return (
    <Stack spacing={3}>
      <Paper className="clm-bento-pop" sx={{ p: 2.6 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={2}
        >
          <Box>
            <Typography variant="h6">
              Autonomous Certificate Lifecycle Automations (8 Core Jobs)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              End-to-end automation covering SSL discovery, expiration monitoring, invalid certificate detection, issuer & validity tracking, expiry notifications, renewal ticketing, approved renewal execution, and post-renewal verification.
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<RocketLaunchIcon />}
            disabled={busyKey !== null}
            onClick={handleRunAll}
            sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
          >
            {busyKey === "all" ? "Running Pipeline..." : "Run All 8 Automations"}
          </Button>
        </Stack>
      </Paper>

      {banner && (
        <Alert severity="success" onClose={() => setBanner(null)}>
          {banner}
        </Alert>
      )}

      {/* 8 Automation Capability Cards */}
      <Grid container spacing={2} alignItems="stretch">
        {rules.map((rule, idx) => (
          <Grid key={rule.id} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Paper
              className="clm-hover-card"
              sx={{
                p: 2.2,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: rule.enabled ? 1 : 0.68,
                animation: `bentoPopIn 0.38s cubic-bezier(0.34, 1.56, 0.64, 1) ${idx * 0.04}s both`,
              }}
            >
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.2 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    {capabilityIcon(rule.capability)}
                    <Chip size="small" label={rule.rule_code} variant="outlined" />
                  </Stack>
                  <Switch
                    size="small"
                    checked={rule.enabled}
                    onChange={() => handleToggleRule(rule)}
                  />
                </Stack>
                <Typography variant="subtitle1" sx={{ mb: 0.5 }}>
                  {rule.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.4, lineHeight: 1.45 }}>
                  {rule.description}
                </Typography>
              </Box>

              <Box>
                {rule.last_summary && (
                  <Typography
                    variant="caption"
                    color="primary.main"
                    display="block"
                    sx={{ mb: 1.1, fontWeight: 600 }}
                  >
                    Last: {rule.last_summary}
                  </Typography>
                )}
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Chip size="small" label={`${rule.schedule_cron} · ${rule.total_runs} runs`} />
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<PlayArrowIcon />}
                    disabled={busyKey !== null || !rule.enabled}
                    onClick={() => handleRunRule(rule)}
                    sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
                  >
                    {busyKey === rule.rule_code ? "Running..." : "Run"}
                  </Button>
                </Stack>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Operational Output Sub-Tabs */}
      <Paper sx={{ p: 0, overflow: "hidden" }}>
        <Box sx={{ px: 2, pt: 1, borderBottom: 1, borderColor: "divider" }}>
          <Tabs value={subTab} onChange={(_, v) => setSubTab(v)} variant="scrollable" scrollButtons="auto">
            <Tab label={`Renewal Tickets (${tickets.length})`} />
            <Tab label={`Sent Notifications (${notifications.length})`} />
            <Tab label={`Issuer & Validity Tracker (${issuerValidity.length})`} />
            <Tab label={`Automation Run History (${runs.length})`} />
          </Tabs>
        </Box>

        {subTab === 0 && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Ticket ID</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Certificate</TableCell>
                  <TableCell>Assigned Team</TableCell>
                  <TableCell>ITSM Sync</TableCell>
                  <TableCell>Due Date</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tickets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No automated renewal tickets created yet. Click <strong>Run All 8 Automations</strong> above to generate tickets for expiring certificates.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  tickets.map((t) => (
                    <TableRow
                      key={t.id}
                      hover
                      onClick={() => onSelectCert(t.certificate_id)}
                      sx={{ cursor: "pointer" }}
                    >
                      <TableCell sx={{ fontWeight: 700 }}>{t.ticket_key}</TableCell>
                      <TableCell>
                        <Chip size="small" label={t.priority} color={severityColor(t.priority)} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600} color="primary.main">
                          {t.common_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {t.title}
                        </Typography>
                      </TableCell>
                      <TableCell>{t.assigned_team}</TableCell>
                      <TableCell>{t.external_itsm_system}</TableCell>
                      <TableCell>{new Date(t.due_date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={t.status.replace("_", " ").toUpperCase()}
                          color={
                            t.status === "verified_closed"
                              ? "success"
                              : t.status === "in_progress"
                              ? "info"
                              : "warning"
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {subTab === 1 && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Dispatched</TableCell>
                  <TableCell>Channel</TableCell>
                  <TableCell>Severity</TableCell>
                  <TableCell>Recipient</TableCell>
                  <TableCell>Subject & Message</TableCell>
                  <TableCell>Delivery</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {notifications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No expiry notifications dispatched yet. Run <strong>Send Expiry Notifications</strong> above to dispatch alerts.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  notifications.map((n) => (
                    <TableRow
                      key={n.id}
                      hover
                      onClick={() => onSelectCert(n.certificate_id)}
                      sx={{ cursor: "pointer" }}
                    >
                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        {new Date(n.dispatched_at).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={n.channel} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={n.severity} color={severityColor(n.severity)} />
                      </TableCell>
                      <TableCell>{n.recipient}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{n.subject}</Typography>
                        <Typography variant="caption" color="text.secondary">{n.body_preview}</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={n.delivery_status} color="success" />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {subTab === 2 && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Certificate</TableCell>
                  <TableCell>Provider</TableCell>
                  <TableCell>Issuer (CA)</TableCell>
                  <TableCell>CA Trust</TableCell>
                  <TableCell>Valid From &rarr; Until</TableCell>
                  <TableCell>Lifetime / Left</TableCell>
                  <TableCell>Health</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {issuerValidity.map((row) => (
                  <TableRow
                    key={row.certificate_id}
                    hover
                    onClick={() => onSelectCert(row.certificate_id)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell>
                      <Typography variant="body2" fontWeight={700} color="primary.main">
                        {row.common_name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.cert_uid}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={row.cloud_provider}
                        sx={{ bgcolor: providerColor(row.cloud_provider), color: "#fff" }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{row.ca_name}</Typography>
                      <Typography variant="caption" color="text.secondary">{row.issuer_organization}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={row.ca_approved ? "Approved CA" : "Unapproved"}
                        color={row.ca_approved ? "success" : "error"}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {new Date(row.valid_from).toLocaleDateString()} &rarr;{" "}
                      {new Date(row.valid_until).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {row.total_lifetime_days}d total ·{" "}
                      <strong>{row.days_remaining <= 0 ? "Expired" : `${row.days_remaining}d left`}</strong>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={row.validity_health}
                        color={
                          row.validity_health === "Healthy"
                            ? "success"
                            : row.validity_health === "Renewal Due"
                            ? "info"
                            : row.validity_health === "Policy Warning"
                            ? "warning"
                            : "error"
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {subTab === 3 && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Run ID</TableCell>
                  <TableCell>Capability</TableCell>
                  <TableCell>Trigger</TableCell>
                  <TableCell>Processed / Actions</TableCell>
                  <TableCell>Duration</TableCell>
                  <TableCell>Summary</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {runs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No automation runs recorded yet.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  runs.map((r) => (
                    <TableRow key={r.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{r.run_uid}</TableCell>
                      <TableCell>
                        <Chip size="small" label={r.capability} variant="outlined" />
                      </TableCell>
                      <TableCell>{r.trigger_type}</TableCell>
                      <TableCell>
                        {r.items_processed} / {r.actions_taken}
                      </TableCell>
                      <TableCell>{r.duration_ms} ms</TableCell>
                      <TableCell>{r.summary}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
};
