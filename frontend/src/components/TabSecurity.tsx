import React, { useMemo, useState } from "react";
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
import SecurityIcon from "@mui/icons-material/Security";
import { clmApi } from "../api";
import { SecurityFinding } from "../types";
import { severityColor } from "../theme";

const ALL_13_CHECKS = [
  "Weak key size",
  "Signature algorithm",
  "Self-signed certificate",
  "Expired certificate",
  "Domain mismatch",
  "SAN validation",
  "Certificate chain",
  "Revocation",
  "Wildcard usage",
  "Duplicate certificates",
  "Private key security",
  "Unused certificates",
  "Orphan certificates",
];

interface Props {
  findings: SecurityFinding[];
  onSelectCert: (id: number) => void;
  onRefresh: () => void;
}

export const TabSecurity: React.FC<Props> = ({ findings, onSelectCert, onRefresh }) => {
  const [sevFilter, setSevFilter] = useState("All");
  const [catFilter, setCatFilter] = useState("All");
  const [running, setRunning] = useState(false);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of ALL_13_CHECKS) map[c] = 0;
    for (const f of findings) {
      map[f.check_category] = (map[f.check_category] || 0) + 1;
    }
    return map;
  }, [findings]);

  const filtered = findings.filter((f) => {
    if (sevFilter !== "All" && f.severity !== sevFilter) return false;
    if (catFilter !== "All" && f.check_category !== catFilter) return false;
    return true;
  });

  const handleRunScan = async () => {
    setRunning(true);
    try {
      await clmApi.runSecurityAssess();
      onRefresh();
    } finally {
      setRunning(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 2.5 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1.5} sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6">13-Point Cryptographic & Security Assessment Engine</Typography>
            <Typography variant="body2" color="text.secondary">
              Continuous validation of key strength, signature hashes, chains, revocation, SANs, key storage, and shadow/orphan exposure.
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<SecurityIcon />}
            onClick={handleRunScan}
            disabled={running}
            sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
          >
            {running ? "Scanning..." : "Run Full Security Assessment"}
          </Button>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
            gap: 1.25,
          }}
        >
          {ALL_13_CHECKS.map((chk) => {
            const count = countsByCategory[chk] || 0;
            const active = catFilter === chk;
            return (
              <Paper
                key={chk}
                className="clm-hover-card"
                onClick={() => setCatFilter(active ? "All" : chk)}
                sx={{
                  p: 1.5,
                  cursor: "pointer",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  borderColor: active ? "primary.main" : count > 0 ? "warning.main" : "success.main",
                  borderWidth: 1,
                  borderStyle: "solid",
                  bgcolor: active ? "action.selected" : "background.default",
                }}
              >
                <Typography variant="caption" color="text.secondary" display="block" sx={{ fontWeight: 600 }}>
                  {chk}
                </Typography>
                <Typography
                  variant="h6"
                  sx={{ color: count > 0 ? "warning.main" : "success.main", fontWeight: 700, mt: 0.5 }}
                >
                  {count}
                </Typography>
              </Paper>
            );
          })}
        </Box>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={2}>
          <Typography variant="h6">Open Security Findings ({filtered.length})</Typography>
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
            <TextField
              select
              size="small"
              label="Category"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              sx={{ minWidth: 190 }}
            >
              <MenuItem value="All">All Checks</MenuItem>
              {ALL_13_CHECKS.map((c) => (
                <MenuItem key={c} value={c}>{c}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Severity"
              value={sevFilter}
              onChange={(e) => setSevFilter(e.target.value)}
              sx={{ minWidth: 130 }}
            >
              {["All", "Critical", "High", "Medium", "Low"].map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
          </Stack>
        </Stack>
      </Paper>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Severity</TableCell>
              <TableCell>Security Check</TableCell>
              <TableCell>Certificate</TableCell>
              <TableCell>Finding Details</TableCell>
              <TableCell>Remediation</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((f) => (
              <TableRow
                key={f.id}
                hover
                onClick={() => onSelectCert(f.certificate_id)}
                sx={{ cursor: "pointer" }}
              >
                <TableCell>
                  <Chip size="small" label={f.severity} color={severityColor(f.severity)} />
                </TableCell>
                <TableCell>
                  <Chip size="small" label={f.check_category} variant="outlined" />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600} color="primary">
                    {f.common_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {f.cloud_provider} · {f.certificate_name}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>{f.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{f.description}</Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">{f.remediation}</Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
};
