import React, { useMemo, useState } from "react";
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import AddIcon from "@mui/icons-material/Add";
import DownloadIcon from "@mui/icons-material/Download";
import SearchIcon from "@mui/icons-material/Search";
import { clmApi } from "../api";
import { Certificate } from "../types";
import { providerColor, severityColor } from "../theme";

interface Props {
  certificates: Certificate[];
  onSelectCert: (id: number) => void;
  onRefresh: () => void;
}

export const TabInventory: React.FC<Props> = ({ certificates, onSelectCert, onRefresh }) => {
  const [search, setSearch] = useState("");
  const [provider, setProvider] = useState("All");
  const [env, setEnv] = useState("All");
  const [risk, setRisk] = useState("All");
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    name: "",
    common_name: "",
    sans: "",
    cloud_provider: "Azure",
    environment: "Prod",
    region: "eastus",
    ca_name: "DigiCert Global G2",
    key_algorithm: "RSA",
    key_size: 2048,
    cert_type: "OV",
    days_valid: 365,
    private_key_storage_ref: "azure-kv://az-prod-sec-kv/keys/new-cert",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter((c) => {
      if (provider !== "All" && c.cloud_provider !== provider) return false;
      if (env !== "All" && c.environment !== env) return false;
      if (risk !== "All" && c.risk_level !== risk) return false;
      if (q) {
        const hit =
          c.name.toLowerCase().includes(q) ||
          c.common_name.toLowerCase().includes(q) ||
          c.cert_uid.toLowerCase().includes(q) ||
          c.ca_name.toLowerCase().includes(q) ||
          c.sans.some((s) => s.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [certificates, search, provider, env, risk]);

  const handleRegister = async () => {
    if (!form.name || !form.common_name) return;
    await clmApi.registerCertificate({
      ...form,
      sans: form.sans
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setOpenAdd(false);
    setForm({ ...form, name: "", common_name: "", sans: "" });
    onRefresh();
  };

  const handleExportCsv = () => {
    const headers = [
      "cert_uid",
      "name",
      "common_name",
      "cloud_provider",
      "environment",
      "ca_name",
      "key_algorithm",
      "key_size",
      "days_remaining",
      "lifecycle_status",
      "risk_level",
      "security_score",
    ];
    const rows = filtered.map((c) =>
      [
        c.cert_uid,
        c.name,
        c.common_name,
        c.cloud_provider,
        c.environment,
        c.ca_name,
        c.key_algorithm,
        c.key_size,
        c.days_remaining,
        c.lifecycle_status,
        c.risk_level,
        c.security_score,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cloudsecops360-certificates.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Stack spacing={2.5}>
      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} alignItems={{ xs: "stretch", md: "center" }} flexWrap="wrap" useFlexGap>
          <TextField
            size="small"
            placeholder="Search CN, SAN, ID, CA, or resource name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: 1, minWidth: 240 }}
            slotProps={{
              input: {
                startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: "text.secondary" }} />,
              },
            }}
          />
          <TextField
            select
            size="small"
            label="Provider"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            sx={{ minWidth: 140 }}
          >
            {["All", "Azure", "AWS", "GCP", "On-Prem", "External"].map((p) => (
              <MenuItem key={p} value={p}>{p}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Environment"
            value={env}
            onChange={(e) => setEnv(e.target.value)}
            sx={{ minWidth: 130 }}
          >
            {["All", "Prod", "UAT", "QA", "Dev", "External"].map((eOpt) => (
              <MenuItem key={eOpt} value={eOpt}>{eOpt}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            size="small"
            label="Risk"
            value={risk}
            onChange={(e) => setRisk(e.target.value)}
            sx={{ minWidth: 130 }}
          >
            {["All", "Critical", "High", "Medium", "Low"].map((r) => (
              <MenuItem key={r} value={r}>{r}</MenuItem>
            ))}
          </TextField>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExportCsv} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
            Export CSV
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenAdd(true)} sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
            Register Certificate
          </Button>
        </Stack>
      </Paper>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Common Name & ID</TableCell>
              <TableCell>Cloud / Source</TableCell>
              <TableCell>Issuer (CA)</TableCell>
              <TableCell>Algo / Type</TableCell>
              <TableCell>Validity</TableCell>
              <TableCell>Env & Owner</TableCell>
              <TableCell>Lifecycle</TableCell>
              <TableCell>Score / Risk</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((c) => (
              <TableRow
                key={c.id}
                hover
                onClick={() => onSelectCert(c.id)}
                sx={{ cursor: "pointer" }}
              >
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {c.common_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {c.cert_uid} · {c.name} ({c.deployments_count} targets)
                  </Typography>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.8} alignItems="center">
                    <Chip
                      size="small"
                      label={c.cloud_provider}
                      sx={{ bgcolor: providerColor(c.cloud_provider), color: "#fff" }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {c.is_cloud_managed ? "Managed" : "Host/Ext"}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {c.region}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{c.ca_name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Auto-renew: {c.auto_renewal_enabled ? "On" : "Off"}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {c.key_algorithm}-{c.key_size}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {c.cert_type} · {c.signature_algorithm}
                  </Typography>
                </TableCell>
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
                  <Typography variant="caption" color="text.secondary">
                    {new Date(c.valid_until).toLocaleDateString()}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip size="small" label={c.environment} variant="outlined" sx={{ mr: 0.5 }} />
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.3 }}>
                    {c.owner ? c.owner.team_name : "Orphan (Unassigned)"}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={c.lifecycle_status}
                    color={
                      c.lifecycle_status === "expired" || c.lifecycle_status === "revoked"
                        ? "error"
                        : c.lifecycle_status === "renewed"
                        ? "info"
                        : "success"
                    }
                  />
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.8} alignItems="center">
                    <Typography variant="body2" fontWeight={700}>
                      {c.security_score}
                    </Typography>
                    <Chip size="small" label={c.risk_level} color={severityColor(c.risk_level)} />
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openAdd} onClose={() => setOpenAdd(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Register Certificate Metadata</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Certificate Resource Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Common Name (CN)"
                value={form.common_name}
                onChange={(e) => setForm({ ...form, common_name: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="SANs (comma-separated)"
                value={form.sans}
                onChange={(e) => setForm({ ...form, sans: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Cloud / Platform"
                value={form.cloud_provider}
                onChange={(e) => setForm({ ...form, cloud_provider: e.target.value })}
              >
                {["Azure", "AWS", "GCP", "On-Prem", "External"].map((p) => (
                  <MenuItem key={p} value={p}>{p}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Environment"
                value={form.environment}
                onChange={(e) => setForm({ ...form, environment: e.target.value })}
              >
                {["Prod", "UAT", "QA", "Dev"].map((envOpt) => (
                  <MenuItem key={envOpt} value={envOpt}>{envOpt}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="CA Name"
                value={form.ca_name}
                onChange={(e) => setForm({ ...form, ca_name: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Validity (Days)"
                value={form.days_valid}
                onChange={(e) => setForm({ ...form, days_valid: Number(e.target.value) })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Vault / HSM Key Reference (no private keys stored)"
                value={form.private_key_storage_ref}
                onChange={(e) => setForm({ ...form, private_key_storage_ref: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenAdd(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleRegister}>
            Register
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};
