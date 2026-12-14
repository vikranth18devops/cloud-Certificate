import React, { useMemo, useState } from "react";
import {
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
import HistoryIcon from "@mui/icons-material/History";
import { AuditLog } from "../types";

interface Props {
  logs: AuditLog[];
  onSelectCert: (id: number) => void;
}

export const TabAudit: React.FC<Props> = ({ logs, onSelectCert }) => {
  const [actionFilter, setActionFilter] = useState("All");

  const actions = useMemo(
    () => ["All", ...Array.from(new Set(logs.map((l) => l.action)))],
    [logs]
  );

  const filtered = logs.filter((l) => actionFilter === "All" || l.action === actionFilter);

  return (
    <Stack spacing={2.5}>
      <Paper sx={{ p: 2.2 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={2}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <HistoryIcon color="primary" />
            <div>
              <Typography variant="h6">Immutable Certificate Audit & Change Trail</Typography>
              <Typography variant="body2" color="text.secondary">
                Tracks discovery, validation, renewal approvals, deployments, rollbacks, and policy configuration changes.
              </Typography>
            </div>
          </Stack>
          <TextField
            select
            size="small"
            label="Filter Action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            sx={{ minWidth: 220, flexShrink: 0 }}
          >
            {actions.map((a) => (
              <MenuItem key={a} value={a}>{a}</MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Timestamp</TableCell>
              <TableCell>Actor</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Resource Affected</TableCell>
              <TableCell>Validation</TableCell>
              <TableCell>Details</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((l) => (
              <TableRow key={l.id} hover>
                <TableCell sx={{ whiteSpace: "nowrap" }}>
                  {new Date(l.event_timestamp).toLocaleString()}
                </TableCell>
                <TableCell>{l.actor}</TableCell>
                <TableCell>
                  <Chip size="small" label={l.action} variant="outlined" />
                </TableCell>
                <TableCell
                  sx={{ cursor: l.certificate_id ? "pointer" : "default", color: l.certificate_id ? "primary.main" : "inherit" }}
                  onClick={() => l.certificate_id && onSelectCert(l.certificate_id)}
                >
                  {l.resource_affected}
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={l.validation_succeeded ? "Verified" : "Failed / Alert"}
                    color={l.validation_succeeded ? "success" : "error"}
                  />
                </TableCell>
                <TableCell>{l.details}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
};
