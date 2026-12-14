import { PaletteMode, createTheme } from "@mui/material/styles";

export function createAppTheme(mode: PaletteMode = "light") {
  const isLight = mode === "light";

  return createTheme({
    palette: {
      mode,
      primary: { main: isLight ? "#5d87ff" : "#6e95ff", contrastText: "#ffffff" }, // TailwindAdmin Primary Blue-Indigo
      secondary: { main: isLight ? "#49beff" : "#5cc6ff", contrastText: "#ffffff" }, // TailwindAdmin Secondary Sky
      success: { main: isLight ? "#13deb9" : "#2be8c5", contrastText: "#064e3b" }, // TailwindAdmin Mint Emerald
      warning: { main: isLight ? "#ffae1f" : "#ffbe47", contrastText: "#451a03" }, // TailwindAdmin Amber
      error: { main: isLight ? "#fa896b" : "#fb9b82", contrastText: "#ffffff" }, // TailwindAdmin Soft Coral-Red
      info: { main: isLight ? "#539bff" : "#6ba9ff", contrastText: "#ffffff" },
      background: {
        default: isLight ? "#f8fafc" : "#0b1120", // Tailwind Slate-50 / Slate-950
        paper: isLight ? "#ffffff" : "#111827",
      },
      text: {
        primary: isLight ? "#1e293b" : "#f1f5f9", // Tailwind Slate-800
        secondary: isLight ? "#64748b" : "#94a3b8", // Tailwind Slate-500
      },
      divider: isLight ? "#e2e8f0" : "rgba(148, 163, 184, 0.14)",
    },
    typography: {
      fontFamily: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      h4: {
        fontWeight: 800,
        letterSpacing: "-0.025em",
      },
      h5: {
        fontWeight: 700,
        letterSpacing: "-0.02em",
      },
      h6: {
        fontWeight: 700,
        letterSpacing: "-0.015em",
      },
      subtitle1: { fontWeight: 700 },
      subtitle2: {
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.07em",
        fontSize: "0.69rem",
      },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(148, 163, 184, 0.14)",
            boxShadow: isLight
              ? "0 2px 10px -2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03)"
              : "0 8px 24px rgba(0, 0, 0, 0.35)",
            transition:
              "transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.24s ease, border-color 0.2s ease",
            "&:not(.MuiAppBar-root):not(.MuiDrawer-paper):not(.MuiPopover-paper):not(.MuiDialog-paper):hover": {
              transform: "translateY(-3px)",
              borderColor: isLight ? "rgba(93, 135, 255, 0.45)" : "rgba(110, 149, 255, 0.5)",
              boxShadow: isLight
                ? "0 16px 32px -10px rgba(93, 135, 255, 0.18), 0 4px 12px rgba(15, 23, 42, 0.05)"
                : "0 16px 32px rgba(0, 0, 0, 0.5)",
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 8,
            boxShadow: "none",
            transition: "all 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)",
            "&:hover": {
              transform: "translateY(-1px)",
              boxShadow: isLight ? "0 6px 16px rgba(93, 135, 255, 0.24)" : "none",
            },
            "&:active": { transform: "scale(0.97)" },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            transition: "box-shadow 0.18s ease",
            "&.Mui-focused": {
              boxShadow: "0 0 0 3px rgba(93, 135, 255, 0.18)",
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            backgroundColor: isLight ? "#f8fafc" : "#0f172a",
            color: isLight ? "#475569" : "#94a3b8",
            fontWeight: 700,
            fontSize: "0.71rem",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            borderBottom: isLight ? "1px solid #e2e8f0" : "1px solid rgba(148, 163, 184, 0.16)",
          },
          body: {
            fontSize: "0.84rem",
            borderBottom: isLight ? "1px solid #f1f5f9" : "1px solid rgba(148, 163, 184, 0.08)",
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            transition:
              "background-color 0.18s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease",
            "&.MuiTableRow-hover:hover": {
              backgroundColor: isLight ? "#f4f7ff" : "rgba(93, 135, 255, 0.09)",
              transform: "translateX(3px)",
              boxShadow: "inset 3px 0 0 #5d87ff",
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            fontSize: "0.72rem",
            borderRadius: 8,
            transition: "transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)",
            "&:hover": {
              transform: "translateY(-1px) scale(1.04)",
            },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
            minHeight: 42,
          },
        },
      },
    },
  });
}

export function severityColor(sev: string): "error" | "warning" | "info" | "success" | "default" {
  switch (sev) {
    case "Critical":
      return "error";
    case "High":
      return "warning";
    case "Medium":
      return "info";
    case "Low":
      return "success";
    default:
      return "default";
  }
}

export function providerColor(provider: string): string {
  switch (provider) {
    case "Azure":
      return "#5d87ff";
    case "AWS":
      return "#ffae1f";
    case "GCP":
      return "#13deb9";
    case "On-Prem":
      return "#49beff";
    default:
      return "#fa896b";
  }
}
