import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import UndoIcon from "@mui/icons-material/Undo";
import AddTaskIcon from "@mui/icons-material/AddTask";
import BugReportIcon from "@mui/icons-material/BugReport";
import { clmApi } from "../api";
import { Certificate, RenewalWorkflow } from "../types";

const PIPELINE_STEPS = [
  "Expiry Detected",
  "Target & Owner",
  "Renewal Request",
  "Human Approval",
  "CA Renewal",
  "Target Deploy",
  "TLS Verification",
  "Completed & Audited",
];

interface Props {
  renewals: RenewalWorkflow[];
  certificates: Certificate[];
  onSelectCert: (id: number) => void;
  onRefresh: () => void;
}

export const TabRenewals: React.FC<Props> = ({
  renewals,
  certificates,
  onSelectCert,
  onRefresh,
}) => {
  const [openInit, setOpenInit] = useState(false);
  const [selectedCertId, setSelectedCertId] = useState<number>(certificates[0]?.id || 0);
  const [notes, setNotes] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    if (certificates.length > 0 && !certificates.some((c) => c.id === selectedCertId)) {
      setSelectedCertId(certificates[0].id);
    }
  }, [certificates, selectedCertId]);

  const handleInitiate = async () => {
    if (!selectedCertId) return;
    const wf = await clmApi.initiateRenewal({
      certificate_id: selectedCertId,
      requires_human_approval: true,
      notes: notes || undefined,
    });
    setOpenInit(false);
    setNotes("");
    setBanner(`Created renewal workflow ${wf.workflow_uid} awaiting human approval.`);
    onRefresh();
  };

  const handleApproveExecute = async (id: number, simulateFailure = false) => {
    setBusyId(id);
    try {
      const wf = await clmApi.approveExecuteRenewal(id, simulateFailure);
      setBanner(
        wf.stage === "completed"
          ? `Workflow ${wf.workflow_uid} approved, deployed to ${wf.verified_targets} target(s), and verified via TLS handshake.`
          : `Workflow ${wf.workflow_uid} simulated failure safely — existing production certificate preserved.`
      );
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleRollback = async (id: number) => {
    setBusyId(id);
    try {
      const wf = await clmApi.rollbackRenewal(id);
      setBanner(`Workflow ${wf.workflow_uid} rolled back cleanly to previous thumbprint.`);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Stack spacing={3}>
      <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={2}
          sx={{ mb: 2.5 }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6">Zero-Downtime Automated Renewal Pipeline</Typography>
            <Typography variant="body2" color="text.secondary">
              Approval-gated renewal, multi-target deployment, post-deploy endpoint TLS verification, and one-click rollback.
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddTaskIcon />}
            onClick={() => setOpenInit(true)}
            disabled={certificates.length === 0}
            sx={{
              flexShrink: 0,
              whiteSpace: "nowrap",
              alignSelf: { xs: "stretch", sm: "center" },
            }}
          >
            Initiate Renewal Request
          </Button>
        </Stack>

        <Box sx={{ width: "100%", overflowX: "auto", pb: 0.5 }}>
          <Stepper
            activeStep={8}
            alternativeLabel
            sx={{
              minWidth: 680,
              "& .MuiStepLabel-label": {
                mt: 0.75,
                fontSize: "0.75rem",
                lineHeight: 1.25,
                whiteSpace: "normal",
              },
            }}
          >
            {PIPELINE_STEPS.map((label) => (
              <Step key={label} completed>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>
      </Paper>

      {banner && <Alert severity="info">{banner}</Alert>}

      <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
        <Table size="small" sx={{ minWidth: 880 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ whiteSpace: "nowrap" }}>Workflow ID</TableCell>
              <TableCell>Certificate & Cloud</TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>CA Provider</TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>Stage</TableCell>
              <TableCell sx={{ whiteSpace: "nowrap" }}>Targets</TableCell>
              <TableCell>Approval & Notes</TableCell>
              <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                Workflow Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {renewals.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    No renewal workflows found for the active data scope.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              renewals.map((r) => (
                <TableRow
                  key={r.id}
                  hover
                  sx={{ "& td": { verticalAlign: "middle", py: 1.4 } }}
                >
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    <Typography variant="body2" fontWeight={700}>
                      {r.workflow_uid}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(r.initiated_at).toLocaleString()}
                    </Typography>
                  </TableCell>
                  <TableCell
                    sx={{ cursor: "pointer", minWidth: 190 }}
                    onClick={() => onSelectCert(r.certificate_id)}
                  >
                    <Typography variant="body2" fontWeight={600} color="primary">
                      {r.common_name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {r.cloud_provider} · {r.environment} · {r.certificate_name}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{r.ca_provider}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    <Chip
                      size="small"
                      label={r.stage.replace("_", " ").toUpperCase()}
                      color={
                        r.stage === "completed"
                          ? "success"
                          : r.stage === "failed"
                          ? "error"
                          : r.stage === "rolled_back"
                          ? "default"
                          : "warning"
                      }
                    />
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 600 }}>
                    {r.verified_targets} / {r.total_targets}
                  </TableCell>
                  <TableCell sx={{ minWidth: 220, maxWidth: 300 }}>
                    <Typography variant="caption" display="block" sx={{ fontWeight: 500 }}>
                      Req: {r.requested_by}
                      {r.approved_by ? ` · Appr: ${r.approved_by}` : ""}
                    </Typography>
                    <Typography
                      variant="caption"
                      color={r.failure_reason ? "error.main" : "text.secondary"}
                      display="block"
                      sx={{ mt: 0.3, lineHeight: 1.35 }}
                    >
                      {r.failure_reason || r.notes}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Stack
                      direction={{ xs: "column", md: "row" }}
                      spacing={1}
                      justifyContent="flex-end"
                      alignItems={{ xs: "stretch", md: "center" }}
                      flexWrap="wrap"
                      useFlexGap
                    >
                      {(r.stage === "pending_approval" || r.stage === "failed") && (
                        <>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            startIcon={<PlayArrowIcon />}
                            disabled={busyId === r.id}
                            onClick={() => handleApproveExecute(r.id, false)}
                            sx={{ whiteSpace: "nowrap", minWidth: "fit-content" }}
                          >
                            Approve & Deploy
                          </Button>
                          {r.stage === "pending_approval" && (
                            <Button
                              size="small"
                              variant="outlined"
                              color="warning"
                              startIcon={<BugReportIcon />}
                              disabled={busyId === r.id}
                              onClick={() => handleApproveExecute(r.id, true)}
                              sx={{ whiteSpace: "nowrap", minWidth: "fit-content" }}
                            >
                              Test Fail-Safe
                            </Button>
                          )}
                        </>
                      )}
                      {r.stage === "completed" && r.rollback_available && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="warning"
                          startIcon={<UndoIcon />}
                          disabled={busyId === r.id}
                          onClick={() => handleRollback(r.id)}
                          sx={{ whiteSpace: "nowrap", minWidth: "fit-content" }}
                        >
                          Rollback
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openInit} onClose={() => setOpenInit(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Initiate Certificate Renewal Workflow</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Select Certificate"
              value={selectedCertId || ""}
              onChange={(e) => setSelectedCertId(Number(e.target.value))}
            >
              {certificates.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.common_name} ({c.cloud_provider} · {c.days_remaining}d left)
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              multiline
              rows={2}
              size="small"
              label="Change / Approval Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenInit(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleInitiate}>
            Submit for Approval
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};
