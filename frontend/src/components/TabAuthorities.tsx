import React from "react";
import {
  Box,
  Chip,
  Grid2 as Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import { Issuer } from "../types";

interface Props {
  issuers: Issuer[];
}

export const TabAuthorities: React.FC<Props> = ({ issuers }) => {
  const totalSpend = issuers.reduce((acc, i) => acc + i.annual_cost_usd, 0);
  const approvedCount = issuers.filter((i) => i.is_approved).length;

  return (
    <Stack spacing={3}>
      <Grid container spacing={2} alignItems="stretch">
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2.4, height: "100%" }}>
            <Typography variant="subtitle2" color="text.secondary">
              Integrated Certificate Authorities
            </Typography>
            <Typography variant="h4" color="primary" sx={{ mt: 0.5 }}>
              {issuers.length}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {approvedCount} approved · {issuers.length - approvedCount} unapproved/legacy
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2.4, height: "100%" }}>
            <Typography variant="subtitle2" color="text.secondary">
              Annual CA Licensing Spend
            </Typography>
            <Typography variant="h4" color="warning.main" sx={{ mt: 0.5 }}>
              ${totalSpend.toLocaleString()}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Includes commercial Public & Private PKI subscriptions
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2.4, height: "100%" }}>
            <Typography variant="subtitle2" color="text.secondary">
              ACME / API Auto-Renewal Coverage
            </Typography>
            <Typography variant="h4" color="success.main" sx={{ mt: 0.5 }}>
              {issuers.filter((i) => i.auto_renewal_supported).length} / {issuers.length}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              CAs integrated with automated issuance & renewal
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: "divider" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <AccountBalanceIcon color="primary" />
            <Typography variant="h6">Certificate Authority Inventory & Cost Visibility</Typography>
          </Stack>
        </Box>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>CA Name & Organization</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Governance</TableCell>
              <TableCell>Integration</TableCell>
              <TableCell>ACME / Auto-Renew</TableCell>
              <TableCell>Active Certs</TableCell>
              <TableCell align="right">Annual Cost (USD)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {issuers.map((iss) => (
              <TableRow key={iss.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>{iss.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{iss.organization}</Typography>
                </TableCell>
                <TableCell>
                  <Chip size="small" label={iss.ca_type} variant="outlined" />
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={iss.is_approved ? "Approved CA" : "Unapproved"}
                    color={iss.is_approved ? "success" : "error"}
                  />
                </TableCell>
                <TableCell>{iss.api_integration}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={iss.acme_supported ? "ACME v2" : "Proprietary"}
                    variant="outlined"
                    sx={{ mr: 0.5 }}
                  />
                  <Chip
                    size="small"
                    label={iss.auto_renewal_supported ? "Auto" : "Manual"}
                    color={iss.auto_renewal_supported ? "info" : "default"}
                  />
                </TableCell>
                <TableCell>{iss.active_cert_count}</TableCell>
                <TableCell align="right">
                  {iss.annual_cost_usd > 0 ? `$${iss.annual_cost_usd.toLocaleString()}` : "Free / Included"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
};
