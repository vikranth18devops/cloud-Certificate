import React, { useState } from "react";
import {
  Alert,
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
import SyncIcon from "@mui/icons-material/Sync";
import RadarIcon from "@mui/icons-material/Radar";
import { clmApi } from "../api";
import { CloudAccount, ScanHistory } from "../types";
import { providerColor } from "../theme";

interface Props {
  accounts: CloudAccount[];
  scans: ScanHistory[];
  onRefresh: () => void;
}

export const TabDiscovery: React.FC<Props> = ({ accounts, scans, onRefresh }) => {
  const [hostname, setHostname] = useState("example.com");
  const [port, setPort] = useState(443);
  const [env, setEnv] = useState("External");
  const [scanMsg, setScanMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSyncAll = async (cloudAccountId?: number) => {
    setBusy(true);
    setScanMsg(null);
    try {
      const res = await clmApi.syncDiscovery(cloudAccountId ? { cloud_account_id: cloudAccountId } : {});
      setScanMsg({
        type: "success",
        text: `Infrastructure discovery sweep completed across ${res.synced_sources} connected source(s).`,
      });
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleScanEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setScanMsg(null);
    try {
      const res = await clmApi.scanEndpoint({ hostname, port, environment: env });
      setScanMsg({
        type: "success",
        text: `Live TLS scan succeeded for ${hostname}:${port} — Discovered ${String(res.common_name)} (CA: ${String(res.ca_name)}, ${String(res.days_remaining)}d remaining).`,
      });
      onRefresh();
    } catch (err) {
      setScanMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Endpoint scan failed",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: 2.5, height: "100%" }}>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1.5} sx={{ mb: 1.5 }}>
              <Box>
                <Typography variant="h6">Universal Infrastructure-Wide Discovery</Typography>
                <Typography variant="body2" color="text.secondary">
                  Cloud APIs (Azure, AWS, GCP), Kubernetes Secrets/Ingress, Nginx/Apache VMs, On-Premises & Public Endpoints.
                </Typography>
              </Box>
              <Button
                variant="contained"
                startIcon={<SyncIcon />}
                onClick={() => handleSyncAll()}
                disabled={busy}
                sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
              >
                Sync All Sources
              </Button>
            </Stack>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {["Azure Key Vault", "App Gateway", "Front Door", "AKS", "AWS ACM", "ALB / NLB", "CloudFront", "API Gateway", "EKS", "GCP Cert Manager", "GKE", "Nginx / Apache", "Linux / Windows VMs"].map((s) => (
                <Chip key={s} label={s} size="small" variant="outlined" />
              ))}
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper component="form" onSubmit={handleScanEndpoint} sx={{ p: 2.5, height: "100%" }}>
            <Typography variant="h6" sx={{ mb: 0.5 }}>
              Live TLS Endpoint Scanner
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Inspect any live HTTPS/TLS endpoint and automatically ingest its certificate into central inventory.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
              <TextField
                size="small"
                label="Hostname / Domain"
                value={hostname}
                onChange={(e) => setHostname(e.target.value)}
                sx={{ flex: 1 }}
                required
              />
              <TextField
                size="small"
                type="number"
                label="Port"
                value={port}
                onChange={(e) => setPort(Number(e.target.value))}
                sx={{ width: 90 }}
              />
              <TextField
                select
                size="small"
                label="Env"
                value={env}
                onChange={(e) => setEnv(e.target.value)}
                sx={{ width: 110 }}
              >
                {["External", "Prod", "UAT", "QA"].map((o) => (
                  <MenuItem key={o} value={o}>{o}</MenuItem>
                ))}
              </TextField>
              <Button type="submit" variant="outlined" startIcon={<RadarIcon />} disabled={busy}>
                Scan
              </Button>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {scanMsg && <Alert severity={scanMsg.type}>{scanMsg.text}</Alert>}

      <Grid container spacing={2} alignItems="stretch">
        {accounts.map((a) => (
          <Grid key={a.id} size={{ xs: 12, md: 6, lg: 4 }}>
            <Paper className="clm-hover-card" sx={{ p: 2.2, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Chip
                    size="small"
                    label={a.provider}
                    sx={{ bgcolor: providerColor(a.provider), color: "#fff" }}
                  />
                  <Chip size="small" label={a.connection_status} color="success" variant="outlined" />
                </Stack>
                <Typography variant="h6">{a.account_name}</Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.2 }}>
                  ID: {a.account_identifier} · Region: {a.region}
                </Typography>
                <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                  {a.services_enabled.map((svc) => (
                    <Chip key={svc} size="small" label={svc} />
                  ))}
                </Stack>
              </Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                <Typography variant="body2">
                  <strong>{a.certificates_found}</strong> certs · {a.discovery_method}
                </Typography>
                <Button size="small" onClick={() => handleSyncAll(a.id)} disabled={busy} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                  Sync Now
                </Button>
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: "divider" }}>
          <Typography variant="h6">Discovery Scan History</Typography>
        </Box>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Timestamp</TableCell>
              <TableCell>Scan Method</TableCell>
              <TableCell>Target</TableCell>
              <TableCell>Discovered</TableCell>
              <TableCell>Findings</TableCell>
              <TableCell>Duration</TableCell>
              <TableCell>Summary</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {scans.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{new Date(s.started_at).toLocaleString()}</TableCell>
                <TableCell>
                  <Chip size="small" label={s.scan_type} variant="outlined" />
                </TableCell>
                <TableCell>{s.target}</TableCell>
                <TableCell>{s.certs_discovered} ({s.new_certs} new)</TableCell>
                <TableCell>{s.findings_detected}</TableCell>
                <TableCell>{s.duration_ms} ms</TableCell>
                <TableCell>{s.summary}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
};
