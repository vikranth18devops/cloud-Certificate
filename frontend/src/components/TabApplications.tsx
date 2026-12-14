import React from "react";
import {
  Alert,
  Box,
  Chip,
  Grid2 as Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import HubIcon from "@mui/icons-material/Hub";
import { ApplicationMapping } from "../types";
import { providerColor, severityColor } from "../theme";

interface Props {
  applications: ApplicationMapping[];
  onSelectCert: (id: number) => void;
}

export const TabApplications: React.FC<Props> = ({ applications, onSelectCert }) => {
  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <HubIcon color="primary" />
          <Box>
            <Typography variant="h6">Application Dependency & Blast-Radius Mapping</Typography>
            <Typography variant="body2" color="text.secondary">
              Maps Frontend, API Gateway, Backend, Load Balancer, and Internal Service certificates to business applications, environments, and outage impact.
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Grid container spacing={2.5} alignItems="stretch">
        {applications.map((app) => (
          <Grid key={app.id} size={{ xs: 12, lg: 6 }}>
            <Paper className="clm-hover-card" sx={{ p: 2.5, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <Box>
              <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 1.5 }}>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.4 }}>
                    <Chip size="small" label={app.code} variant="outlined" />
                    <Chip size="small" label={app.environment} color="info" />
                    <Chip size="small" label={app.criticality} color={app.criticality === "Tier-1" ? "error" : "default"} />
                  </Stack>
                  <Typography variant="h6">{app.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    BU: {app.business_unit} · Owner: {app.owner ? `${app.owner.team_name} (${app.owner.technical_owner})` : "Unassigned"} · {app.dependent_endpoints_count} dependent endpoints
                  </Typography>
                </Box>
                <Chip
                  size="small"
                  label={`Highest Risk: ${app.highest_risk}`}
                  color={severityColor(app.highest_risk)}
                />
              </Stack>

              <Alert severity={app.expiring_soon_count > 0 ? "warning" : "info"} sx={{ mb: 2 }}>
                <strong>Outage Impact:</strong> {app.outage_impact}
              </Alert>

              <Typography variant="subtitle2" color="primary" sx={{ mb: 1 }}>
                Application Component Topology
              </Typography>
              <Box sx={{ overflowX: "auto", mb: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Component</TableCell>
                    <TableCell>Certificate Domain</TableCell>
                    <TableCell>Hosting Resource</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {app.components_json.map((comp, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{comp.component}</TableCell>
                      <TableCell sx={{ fontFamily: "JetBrains Mono, monospace", fontSize: "0.78rem" }}>
                        {comp.domain}
                      </TableCell>
                      <TableCell>{comp.hosting}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </Box>
              </Box>
              <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                Linked Certificates ({app.certificates_count})
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {app.mapped_certificates.map((c) => (
                  <Chip
                    key={c.id}
                    onClick={() => onSelectCert(c.id)}
                    label={`${c.common_name} (${c.days_remaining <= 0 ? "EXPIRED" : `${c.days_remaining}d`})`}
                    sx={{
                      cursor: "pointer",
                      borderLeft: `4px solid ${providerColor(c.cloud_provider)}`,
                    }}
                    color={c.days_remaining <= 7 ? "error" : c.days_remaining <= 30 ? "warning" : "default"}
                    variant="outlined"
                  />
                ))}
              </Stack>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Stack>
  );
};
