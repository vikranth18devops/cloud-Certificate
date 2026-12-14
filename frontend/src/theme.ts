import { PaletteMode, createTheme } from "@mui/material/styles";

export function createAppTheme(mode: PaletteMode = "light") {
  const isLight = mode === "light";

  return createTheme({
    palette: {
      mode,
      primary: { main: isLight ? "#3874ff" : "#5c8eff", contrastText: "#ffffff" }, // Phoenix Primary Blue
      secondary: { main: isLight ? "#0097eb" : "#38bdf8", contrastText: "#ffffff" }, // Phoenix Info Sky
      success: { main: isLight ? "#25b003" : "#34d399", contrastText: "#ffffff" }, // Phoenix Green
      warning: { main: isLight ? "#e5780b" : "#fbbf24", contrastText: "#ffffff" }, // Phoenix Amber
      error: { main: isLight ? "#fa3b1d" : "#f87171", contrastText: "#ffffff" }, // Phoenix Red
      info: { main: isLight ? "#0097eb" : "#38bdf8", contrastText: "#ffffff" },
      background: {
        default: isLight ? "#f5f7fa" : "#0f111a", // Phoenix #F5F7FA Soft Canvas
        paper: isLight ? "#ffffff" : "#141824", // Phoenix Card / Darknav
      },
      text: {
        primary: isLight ? "#141824" : "#f1f5f9", // Phoenix #141824 Ink
        secondary: isLight ? "#525b75" : "#9fa6bc", // Phoenix #525B75 Slate
      },
      divider: isLight ? "#cbd0dd" : "#222834", // Phoenix #CBD0DD Border
    },
    typography: {
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      h4: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 800,
        letterSpacing: "-0.03em",
        fontVariantNumeric: "tabular-nums",
      },
      h5: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: "-0.025em",
        fontVariantNumeric: "tabular-nums",
      },
      h6: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        fontSize: "1.03rem",
        letterSpacing: "-0.015em",
      },
      subtitle1: {
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
        fontWeight: 700,
        letterSpacing: "-0.01em",
      },
      subtitle2: {
        fontFamily: "'Inter', sans-serif",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.07em",
        fontSize: "0.68rem",
      },
      body1: {
        fontSize: "0.9rem",
        lineHeight: 1.55,
      },
      body2: {
        fontSize: "0.84rem",
        lineHeight: 1.5,
      },
      caption: {
        fontSize: "0.75rem",
        lineHeight: 1.45,
      },
      button: {
        fontFamily: "'Inter', sans-serif",
        fontWeight: 600,
        letterSpacing: "-0.005em",
      },
    },
    shape: { borderRadius: 8 }, // Phoenix crisp 8px radius
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            WebkitFontSmoothing: "antialiased",
            MozOsxFontSmoothing: "grayscale",
            fontFeatureSettings: '"cv02", "cv03", "cv04", "cv11"',
          },
          "code, pre, .mono": {
            fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            border: isLight ? "1px solid #cbd0dd" : "1px solid #222834",
            boxShadow: isLight
              ? "0 1px 2px rgba(20, 24, 36, 0.04)"
              : "0 4px 18px rgba(0, 0, 0, 0.35)",
            transition:
              "transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.22s ease, border-color 0.2s ease",
            "&:not(.MuiAppBar-root):not(.MuiDrawer-paper):not(.MuiPopover-paper):not(.MuiDialog-paper):not(.MuiMenu-paper):hover": {
              transform: "translateY(-3px)",
              borderColor: isLight ? "rgba(56, 116, 255, 0.55)" : "rgba(92, 142, 255, 0.55)",
              boxShadow: isLight
                ? "0 12px 26px -8px rgba(56, 116, 255, 0.16), 0 4px 10px rgba(20, 24, 36, 0.04)"
                : "0 12px 28px rgba(0, 0, 0, 0.5)",
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 6,
            boxShadow: "none",
            transition: "all 0.18s cubic-bezier(0.34, 1.56, 0.64, 1)",
            "&:hover": {
              transform: "translateY(-1px)",
              boxShadow: isLight ? "0 4px 12px rgba(56, 116, 255, 0.22)" : "none",
            },
            "&:active": { transform: "scale(0.97)" },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            transition: "box-shadow 0.16s ease",
            "&.Mui-focused": {
              boxShadow: "0 0 0 3px rgba(56, 116, 255, 0.16)",
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            backgroundColor: isLight ? "#eff2f6" : "#1b202e",
            color: isLight ? "#31374a" : "#cbd0dd",
            fontWeight: 700,
            fontSize: "0.71rem",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            borderBottom: isLight ? "1px solid #cbd0dd" : "1px solid #2a3142",
          },
          body: {
            fontSize: "0.83rem",
            borderBottom: isLight ? "1px solid #e3e6ed" : "1px solid #222834",
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            transition:
              "background-color 0.16s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.16s ease",
            "&.MuiTableRow-hover:hover": {
              backgroundColor: isLight ? "#f0f4ff" : "rgba(56, 116, 255, 0.1)",
              transform: "translateX(3px)",
              boxShadow: "inset 3px 0 0 #3874ff",
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            fontSize: "0.71rem",
            borderRadius: 6,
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
            minHeight: 40,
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
      return "#3874ff";
    case "AWS":
      return "#e5780b";
    case "GCP":
      return "#25b003";
    case "On-Prem":
      return "#0097eb";
    default:
      return "#525b75";
  }
}
