import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import SyncIcon from "@mui/icons-material/Sync";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { clmApi } from "../api";
import { PlatformSettings } from "../types";

type AuthMethod = "portal_browser" | "email_password" | "az_cli" | "service_principal";

interface DetectedSession {
  available: boolean;
  principal?: string;
  tenant_id?: string;
  subscription_id?: string;
  subscription_name?: string;
}

interface Props {
  open: boolean;
  settings: PlatformSettings | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const AzureAuthDialog: React.FC<Props> = ({
  open,
  settings,
  onClose,
  onSuccess,
}) => {
  const [authMethod, setAuthMethod] = useState<AuthMethod>("portal_browser");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenantId, setTenantId] = useState(settings?.azure_tenant_id || "");
  const [clientId, setClientId] = useState(settings?.azure_client_id || "");
  const [clientSecret, setClientSecret] = useState("");
  const [subscriptionId, setSubscriptionId] = useState("");
  const [disableMockData, setDisableMockData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectedCli, setDetectedCli] = useState<DetectedSession | null>(null);

  const probeCliSession = useCallback(async () => {
    try {
      const info = await clmApi.checkAzureCliSession();
      setDetectedCli(info);
    } catch {
      setDetectedCli(null);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    probeCliSession();
    const onFocus = () => probeCliSession();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [open, probeCliSession]);

  const runAuth = async (method: AuthMethod) => {
    setLoading(true);
    setError(null);
    try {
      const res = await clmApi.authenticateAzure({
        auth_method: method,
        email: email.trim() || undefined,
        password: password || undefined,
        tenant_id: tenantId.trim() || undefined,
        client_id: clientId.trim() || undefined,
        client_secret: clientSecret || undefined,
        subscription_id: subscriptionId.trim() || undefined,
        disable_mock_data: disableMockData,
      });
      setPassword("");
      setClientSecret("");
      onSuccess(
        `Azure Portal authenticated as ${res.principal}. Connected ${res.subscriptions.length} subscription(s) and loaded ${res.certs_discovered} live certificate(s).`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Azure Portal authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAuthenticate = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAuth(authMethod);
  };

  const handleSync = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await clmApi.syncAzureNow();
      onSuccess(
        `Azure Portal re-sync complete: ${res.certs_discovered} certificate(s) loaded across ${res.subscriptions.length} subscription(s).`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Azure sync failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    setError(null);
    try {
      await clmApi.disconnectAzure();
      onSuccess("Azure Portal authentication disconnected.");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to disconnect Azure");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LockOutlinedIcon color="primary" />
            <Typography variant="h6">Azure Portal Sign-In (Microsoft Entra ID)</Typography>
          </Stack>
          <Chip
            size="small"
            label={settings?.azure_auth_enabled ? "Connected" : "Not Connected"}
            color={settings?.azure_auth_enabled ? "success" : "default"}
          />
        </Stack>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          {settings?.azure_auth_enabled && (
            <Alert severity="success" icon={<CloudDoneIcon />}>
              <Typography variant="body2" fontWeight={600}>
                Signed in as {settings.azure_principal_name} ({settings.azure_auth_method})
              </Typography>
              <Typography variant="caption" display="block">
                Tenant: {settings.azure_tenant_id || "Default"} · Subscriptions:{" "}
                {settings.azure_subscriptions.length > 0
                  ? settings.azure_subscriptions.join(", ")
                  : "None detected"}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1.2 }}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<SyncIcon />}
                  onClick={handleSync}
                  disabled={loading}
                >
                  Sync Live Azure Data Now
                </Button>
                <Button
                  size="small"
                  color="error"
                  variant="outlined"
                  startIcon={<LinkOffIcon />}
                  onClick={handleDisconnect}
                  disabled={loading}
                >
                  Disconnect
                </Button>
              </Stack>
            </Alert>
          )}

          {!settings?.azure_auth_enabled && detectedCli?.available && (
            <Alert
              severity="success"
              icon={<CheckCircleOutlineIcon />}
              action={
                <Button
                  size="small"
                  variant="contained"
                  color="success"
                  disabled={loading}
                  onClick={() => runAuth("az_cli")}
                  sx={{ whiteSpace: "nowrap" }}
                >
                  Load Live Data
                </Button>
              }
            >
              <Typography variant="body2" fontWeight={700}>
                Active Azure Session Detected: {detectedCli.principal}
              </Typography>
              <Typography variant="caption" display="block">
                Subscription: {detectedCli.subscription_name} ({detectedCli.subscription_id})
              </Typography>
            </Alert>
          )}

          <Typography variant="body2" color="text.secondary">
            Authenticate directly from this dialog so CloudSecOps 360 receives OAuth tokens to load your Azure subscriptions, Key Vaults, Application Gateways, and App Service certificates. (Signing into <code>portal.azure.com</code> manually in another browser tab does not share tokens with localhost.)
          </Typography>

          <Tabs
            value={authMethod}
            onChange={(_, v) => {
              setAuthMethod(v);
              setError(null);
            }}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab value="portal_browser" label="Azure Portal Browser" />
            <Tab value="email_password" label="Email & Password" />
            <Tab value="az_cli" label="Detected CLI Session" />
            <Tab value="service_principal" label="Service Principal" />
          </Tabs>

          <Divider />

          <Box component="form" id="azure-auth-form" onSubmit={handleAuthenticate}>
            <Stack spacing={1.8}>
              {authMethod === "portal_browser" && (
                <>
                  <Alert severity="info">
                    <strong>Recommended (Email, Password & MFA):</strong> Clicking <em>Sign in via Azure Portal Browser</em> launches Microsoft's official OAuth window (<code>login.microsoftonline.com</code>) linked directly to this app. Once you complete sign-in there, live Azure data loads automatically.
                  </Alert>
                  <TextField
                    fullWidth
                    size="small"
                    label="Optional Tenant ID or Domain (e.g. contoso.onmicrosoft.com)"
                    value={tenantId}
                    onChange={(e) => setTenantId(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    size="small"
                    label="Optional Subscription ID Filter"
                    value={subscriptionId}
                    onChange={(e) => setSubscriptionId(e.target.value)}
                  />
                </>
              )}

              {authMethod === "email_password" && (
                <>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    type="email"
                    label="Azure Portal Email / Username"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                  />
                  <TextField
                    fullWidth
                    size="small"
                    required
                    type="password"
                    label="Password (ephemeral, never saved)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <TextField
                    fullWidth
                    size="small"
                    label="Optional Directory (Tenant) ID or Domain"
                    value={tenantId}
                    onChange={(e) => setTenantId(e.target.value)}
                  />
                  <Alert severity="warning">
                    Microsoft Entra accounts with MFA or Personal Microsoft accounts require browser verification — if blocked, switch to the <strong>Azure Portal Browser</strong> tab above.
                  </Alert>
                </>
              )}

              {authMethod === "az_cli" && (
                <Alert severity={detectedCli?.available ? "success" : "info"}>
                  {detectedCli?.available
                    ? `Ready to connect active Azure CLI session (${detectedCli.principal} — ${detectedCli.subscription_name}).`
                    : "No active Azure CLI session detected. Click 'Azure Portal Browser' or run 'az login' in your terminal."}
                </Alert>
              )}

              {authMethod === "service_principal" && (
                <>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    label="Directory (Tenant) ID"
                    value={tenantId}
                    onChange={(e) => setTenantId(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    size="small"
                    required
                    label="Application (Client) ID"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    size="small"
                    required
                    type="password"
                    label="Client Secret (ephemeral, never saved)"
                    value={clientSecret}
                    onChange={(e) => setClientSecret(e.target.value)}
                  />
                  <TextField
                    fullWidth
                    size="small"
                    label="Optional Subscription ID Filter"
                    value={subscriptionId}
                    onChange={(e) => setSubscriptionId(e.target.value)}
                  />
                </>
              )}

              <FormControlLabel
                control={
                  <Checkbox
                    checked={disableMockData}
                    onChange={(e) => setDisableMockData(e.target.checked)}
                    size="small"
                  />
                }
                label="Disable Mock Data automatically after sign-in (show live Azure data only)"
              />

              {loading && authMethod === "portal_browser" && (
                <Alert severity="info">
                  Waiting for Microsoft Azure Portal browser sign-in to finish... Check your browser window.
                </Alert>
              )}

              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={loading}>
          Close
        </Button>
        <Button
          type="submit"
          form="azure-auth-form"
          variant="contained"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : <CloudDoneIcon />}
        >
          {loading
            ? "Signing In & Loading..."
            : authMethod === "portal_browser"
            ? "Sign in via Azure Portal Browser"
            : authMethod === "email_password"
            ? "Sign in with Email & Password"
            : "Connect & Load Live Data"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
