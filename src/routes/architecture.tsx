import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/welltwin/public-shell";
import { Disclaimer, Panel, SectionHeading } from "@/components/welltwin/primitives";

export const Route = createFileRoute("/architecture")({
  head: () => ({
    meta: [
      { title: "Architecture — WellTwin AI data, model and application layers" },
      {
        name: "description",
        content:
          "Reference architecture for WellTwin AI: edge acquisition, historian ingestion, feature store, reduced-order twin, optimiser, recommendation service and operator application, with the synthetic prototype boundary marked.",
      },
      { property: "og:title", content: "Architecture — WellTwin AI" },
      {
        property: "og:description",
        content:
          "From wellsite sensors to an operator recommendation, and exactly which parts the prototype actually implements.",
      },
    ],
  }),
  component: ArchitecturePage,
});

const LAYERS = [
  {
    name: "Acquisition (not in prototype)",
    tone: "border-border",
    items: [
      "Wellhead pressure / temperature transmitters",
      "SRP controller: SPM, stroke, motor load, dynamometer cards",
      "Steam metering: rate, tonnage, quality",
      "Well test separator and lab water-cut results",
    ],
    note: "In a real deployment this layer is read-only through the operator's existing SCADA and historian. The prototype replaces it entirely with a synthetic emulator.",
  },
  {
    name: "Ingestion & storage (emulated)",
    tone: "border-border",
    items: [
      "Time-series ingestion with tag-level quality flags",
      "Cycle register: injection, soak and production phase boundaries",
      "Event log: alerts, work orders, set-point changes",
      "Feature store for model inputs and back-test snapshots",
    ],
    note: "The prototype implements this as a deterministic in-memory data service with the same shape, so screens behave as they would against a historian.",
  },
  {
    name: "Twin & analytics (implemented)",
    tone: "border-primary/50",
    items: [
      "Reduced-order CSS heat and mobility model",
      "Analytical SRP pump and rod-loading model",
      "Failure-risk scoring and P10/P50/P90 forecasting",
      "Constrained optimiser over steam and lift set-points",
      "Feature-contribution explainer",
    ],
    note: "This is the substance of the prototype and runs fully in the browser from a fixed seed, so every judge sees identical numbers.",
  },
  {
    name: "Decision & assurance (implemented)",
    tone: "border-primary/50",
    items: [
      "Recommendation service with guardrails and confidence",
      "Accept / defer / reject workflow with audit trail",
      "Data-quality and model-drift monitors",
      "Report generation and download",
    ],
    note: "Guardrails are first-class: a recommendation that breaches an equipment limit is shown as blocked rather than quietly clipped.",
  },
  {
    name: "Application (implemented)",
    tone: "border-primary/50",
    items: [
      "Control-room UI: command centre, twin, simulator",
      "Role-framed operator views and global search",
      "Protected routes behind a demo sign-in",
    ],
    note: "Authentication in this build is a mock client-side gate for demonstration; it is not a security control.",
  },
];

function ArchitecturePage() {
  return (
    <PublicShell>
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <SectionHeading
            eyebrow="Architecture"
            title="What a production deployment would look like — and what this prototype actually is."
            description="Being explicit about the boundary is part of the submission. The twin, optimiser, assurance layer and application are real code in this build. Everything upstream of them is emulated by a synthetic data service."
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-8 px-4 py-14">
        <Panel title="Layered reference architecture">
          <pre className="overflow-x-auto rounded-md border border-border bg-background p-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
{`  ┌──────────────────────────────────────────────────────────────────────┐
  │  OPERATOR APPLICATION            command centre · twin · simulator   │
  └───────────────▲──────────────────────────────────────────────────────┘
                  │ recommendations, scenarios, reports
  ┌───────────────┴──────────────────────────────────────────────────────┐
  │  DECISION & ASSURANCE     guardrails · audit · drift · data quality   │
  └───────────────▲──────────────────────────────────────────────────────┘
                  │ scored options
  ┌───────────────┴──────────────────────────────────────────────────────┐
  │  DIGITAL TWIN + OPTIMISER                                            │
  │   CSS heat/mobility model ──► inflow ──► SRP lift model ──► risk      │
  └───────────────▲──────────────────────────────────────────────────────┘
                  │ features
  ┌───────────────┴──────────────────────────────────────────────────────┐
  │  FEATURE STORE / TIME SERIES      cycle register · event log          │
  └───────────────▲──────────────────────────────────────────────────────┘
                  │ tags (read only)
  ┌───────────────┴──────────────────────────────────────────────────────┐
  │  SCADA / HISTORIAN / WELLSITE EDGE     ** emulated in prototype **    │
  └──────────────────────────────────────────────────────────────────────┘`}
          </pre>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-2">
          {LAYERS.map((l) => (
            <Panel key={l.name} title={l.name} className={l.tone}>
              <ul className="space-y-1.5">
                {l.items.map((i) => (
                  <li key={i} className="flex gap-2 text-xs text-muted-foreground">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" />
                    {i}
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
                {l.note}
              </p>
            </Panel>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Prototype stack">
            <div className="space-y-1.5">
              {[
                ["Framework", "React 19 + TypeScript, file-based routing"],
                ["Styling", "Tailwind v4 design tokens, shadcn-compatible components"],
                ["Charts", "Recharts with a shared industrial chart theme"],
                ["Data", "Deterministic synthetic engine (seeded mulberry32)"],
                ["Twin", "Pure TypeScript reduced-order model, browser-side"],
                ["State", "Client workflow store for alert and recommendation actions"],
                ["Auth", "Mock demo gate, client-side only"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-border/60 py-1.5 last:border-0">
                  <span className="text-xs text-muted-foreground">{k}</span>
                  <span className="metric-num text-xs">{v}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Path to a real deployment">
            <ol className="space-y-2.5">
              {[
                "History-match the CSS surrogate against several completed cycles per well pattern, and quantify residuals per well rather than per field.",
                "Validate the SRP model against measured dynamometer cards and confirmed failure records, not synthetic labels.",
                "Integrate read-only against the historian, with tag-level quality gating and an explicit fallback when a channel goes stale.",
                "Run the optimiser in advisory shadow mode for at least one full cycle per pattern before any set-point is written.",
                "Put every recommendation through the operator's management-of-change process with engineering sign-off and defined rollback.",
                "Only then consider closed-loop control, and only on non-safety-critical parameters.",
              ].map((s, i) => (
                <li key={i} className="flex gap-3 text-xs leading-relaxed text-muted-foreground">
                  <span className="metric-num shrink-0 text-primary">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <Disclaimer>
          This architecture is a student design proposal. It is not an Oil India Limited reference
          architecture, has not been reviewed by the operator, and the prototype implements only the
          layers marked as such on synthetic data.
        </Disclaimer>

        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/login">Open the demo</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/about">Scope, limits and team</Link>
          </Button>
        </div>
      </section>
    </PublicShell>
  );
}
