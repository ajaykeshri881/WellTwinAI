export interface NavItem {
  to: string;
  label: string;
  group: string;
  hint?: string;
}

/** Every entry maps to a real route file — there are no dead links. */
export const APP_NAV: NavItem[] = [
  { to: "/dashboard", label: "Command Center", group: "Operations", hint: "Field-wide situational view" },
  { to: "/wells", label: "Wells", group: "Operations", hint: "12 synthetic wells" },
  { to: "/alerts", label: "Alerts & Risk", group: "Operations", hint: "Open alerts and risk matrix" },
  { to: "/maintenance", label: "Maintenance", group: "Operations", hint: "Predictive work orders" },

  { to: "/digital-twin", label: "Digital Twin", group: "Twin & Simulation", hint: "Live well-to-surface twin" },
  { to: "/simulator", label: "What-If Simulator", group: "Twin & Simulation", hint: "Scenario comparison" },
  { to: "/optimisation", label: "Optimisation Centre", group: "Twin & Simulation", hint: "Field-wide optimiser" },
  { to: "/recommendations", label: "Operator Recommendation", group: "Twin & Simulation", hint: "Accept / reject workflow" },

  { to: "/css-operations", label: "CSS Operations", group: "Process", hint: "Injection, soak, production" },
  { to: "/css-history", label: "CSS Cycle History", group: "Process", hint: "Cycle-by-cycle performance" },
  { to: "/srp-optimisation", label: "SRP Optimisation", group: "Process", hint: "Pump set-point envelope" },
  { to: "/predictions", label: "Predictions", group: "Process", hint: "Forecast and failure risk" },

  { to: "/reports", label: "Reports", group: "Assurance", hint: "Preview and download" },
  { to: "/data-health", label: "Data & Model Health", group: "Assurance", hint: "Coverage, freshness, drift" },
  { to: "/explainability", label: "Model Explainability", group: "Assurance", hint: "Why the twin said that" },
  { to: "/judge-demo", label: "Judge Demo", group: "Assurance", hint: "Guided 5-minute walkthrough" },
  { to: "/settings", label: "Settings", group: "Assurance", hint: "Units, thresholds, demo reset" },
];

export const APP_GROUPS = ["Operations", "Twin & Simulation", "Process", "Assurance"] as const;

export const PUBLIC_NAV = [
  { to: "/", label: "Overview" },
  { to: "/solution", label: "Solution" },
  { to: "/architecture", label: "Architecture" },
  { to: "/about", label: "About & Demo" },
] as const;
