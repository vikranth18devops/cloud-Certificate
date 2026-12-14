import React from "react";
import {
  Box,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import GavelIcon from "@mui/icons-material/Gavel";
import { clmApi } from "../api";
import { GovernancePolicy } from "../types";
import { severityColor } from "../theme";

interface Props {
  policies: GovernancePolicy[];
  onRefresh: () => void;
}

export const TabCompliance: React.FC<Props> = ({ policies, onRefresh }) => {
  const handleToggle = async (p: GovernancePolicy) => {
    await clmApi.updatePolicy(p.id, { enabled: !p.enabled });
    onRefresh();
  };

  const overallCompliance =
    policies.length > 0
      ? (
          policies
            .filter((p) => p.enabled)
            .reduce((acc, p) => acc + p.compliance_rate, 0) /
          Math.max(policies.filter((p) => p.enabled).length, 1)
        ).toFixed(1)
      : "100.0";

  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <GavelIcon color="primary" />
            <Box>
              <Typography variant="h6">Governance Policy Engine & Compliance Posture</Typography>
              <Typography variant="body2" color="text.secondary">
                Configurable enterprise rules governing ownership, approved CAs, cryptographic strength, key isolation, and expiry SLAs.
              </Typography>
            </Box>
          </Stack>
          <Box sx={{ textAlign: { xs: "left", sm: "right" }, flexShrink: 0 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Overall Compliance
            </Typography>
            <Typography variant="h4" color="primary">
              {overallCompliance}%
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Enabled</TableCell>
              <TableCell>Policy Code & Rule</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Severity</TableCell>
              <TableCell sx={{ minWidth: 180 }}>Compliance Rate</TableCell>
              <TableCell>Violations</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {policies.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell>
                  <Switch checked={p.enabled} onChange={() => handleToggle(p)} size="small" />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {p.policy_code} · {p.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {p.description}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip size="small" label={p.category} variant="outlined" />
                </TableCell>
                <TableCell>
                  <Chip size="small" label={p.severity} color={severityColor(p.severity)} />
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <LinearProgress
                      variant="determinate"
                      value={p.compliance_rate}
                      color={p.compliance_rate >= 90 ? "success" : p.compliance_rate >= 75 ? "warning" : "error"}
                      sx={{ flex: 1, height: 7, borderRadius: 4 }}
                    />
                    <Typography variant="body2" fontWeight={600}>
                      {p.compliance_rate}%
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={`${p.violation_count} violation(s)`}
                    color={p.violation_count > 0 ? "error" : "success"}
                    variant="outlined"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
};
