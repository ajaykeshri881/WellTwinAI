import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/welltwin/app-shell";
import { Disclaimer, Kpi, Panel } from "@/components/welltwin/primitives";
import { HERO_WELL_ID } from "@/lib/demo/wells";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/judge-demo")({
  head: () => ({
    meta: [
      { title: "Judge Demo — WellTwin AI guided seven-minute walkthrough" },
      {
        name: "description",
        content:
          "A guided walkthrough of the WellTwin AI prototype: spot the BGW-08 fault, inspect the twin, explain the diagnosis, simulate the fix and close the loop through the recommendation queue.",
      },
      { property: "og:title", content: "Judge Demo — WellTwin AI guided walkthrough" },
      { property: "og:description", content: "The seven-minute path through the prototype, in the order the story makes sense." },
    ],
  }),
  component: JudgeDemoPage,
});

interface Step {
  n: number;
  title: string;
  minutes: string;
  say: string;
  look: string[];
  to: string;
  search?: Record<string, string>;
  cta: string;
}

const STEPS: Step[] = [
  {
    n: 1,
    title: "Open the Command Center",
    minutes: "0:00 – 1:00",
    say: "Twelve heavy-oil wells, each somewhere in a steam cycle. One field view tells you what is producing, what is taking steam, what is down, and where value is leaking today.",
    look: ["Six field KPIs across the top", "Field map coloured by well status", "Alert feed ordered by severity", "Deferred production against target"],
    to: "/dashboard",
    cta: "Go to Command Center",
  },
  {
    n: 2,
    title: "Triage the highest-value alert",
    minutes: "1:00 – 2:00",
    say: `ALM-1041 on ${HERO_WELL_ID}: pump fillage has fallen from 84% to 63% over nine days. The obvious reading is reservoir depletion. The twin disagrees.`,
    look: ["Severity-ordered triage queue", "Alert detail with the twin's proposed action", "Likelihood-versus-impact risk matrix"],
    to: "/alerts",
    cta: "Open Alerts & Risk",
  },
  {
    n: 3,
    title: "Inspect the digital twin",
    minutes: "2:00 – 3:15",
    say: "The well-to-surface schematic shows heat in the reservoir, the rod string, the pump and the surface facility as one connected system — and the state vector that the twin is solving.",
    look: ["Injection / soak / production modes", "State vector against measured channels", "Modelled-versus-measured residuals", "Heat accounting for the current cycle"],
    to: "/digital-twin",
    search: { well: HERO_WELL_ID },
    cta: "Open Digital Twin",
  },
  {
    n: 4,
    title: "Ask why",
    minutes: "3:15 – 4:15",
    say: "Rising annular fluid level plus pump speed dominate the fillage shortfall. Inflow is below what the pump is displacing: this is a lift problem, not a reservoir problem. Adding steam would waste money.",
    look: ["Ranked feature contributions", "Counterfactual table including 'more steam instead'", "Pump-speed sensitivity curves", "Stated limits of the explanation"],
    to: "/explainability",
    cta: "Open Explainability",
  },
  {
    n: 5,
    title: "Simulate the fix",
    minutes: "4:15 – 5:30",
    say: "Drop speed from 6.4 to 5.5 SPM and lengthen the stroke to 120 inches. Displacement holds, fillage recovers, peak rod load falls. Save it as a scenario and compare it against baseline.",
    look: ["Eight CSS and SRP set-point sliders", "Scenario comparison with preferred-direction colouring", "Sensitivity sweep on any single input", "Guardrail advisories when a limit is crossed"],
    to: "/simulator",
    search: { well: HERO_WELL_ID },
    cta: "Open What-If Simulator",
  },
  {
    n: 6,
    title: "Close the loop with the operator",
    minutes: "5:30 – 6:30",
    say: "The recommendation carries its rationale, its confidence, the exact set-point change, the modelled outcome and its guardrails. A human accepts, defers or rejects it — and the decision is logged.",
    look: ["Set-point change from → to", "Guardrails panel", "Operator note and audit trail", "Accept / defer / reject workflow"],
    to: "/recommendations",
    cta: "Open Recommendations",
  },
  {
    n: 7,
    title: "Show the assurance layer",
    minutes: "6:30 – 7:00",
    say: "Two channels are degraded and one model is drifting — and the app says so on its own screen rather than hiding it. Then export the report pack, which carries the synthetic-data notice in its header.",
    look: ["Channel coverage and freshness", "Model cards with drift state", "Report preview and download"],
    to: "/data-health",
    cta: "Open Data & Model Health",
  },
];

function JudgeDemoPage() {
  const [done, setDone] = useState<number[]>([]);
  const [active, setActive] = useState(1);
  const step = STEPS.find((s) => s.n === active)!;

  return (
    <AppShell
      title="Judge Demo"
      subtitle="A seven-minute guided path through the prototype, in the order the story makes sense."
      actions={
        <>
          <Button size="sm" variant="outline" onClick={() => setDone([])}>
            Reset progress
          </Button>
          <Button size="sm" variant="outline" onClick={() => setActive(Math.min(active + 1, STEPS.length))}>
            Next step →
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Walkthrough steps" value={STEPS.length} />
        <Kpi label="Marked complete" value={done.length} tone="ok" />
        <Kpi label="Run time" value="≈ 7" unit="min" />
        <Kpi label="Hero well" value={HERO_WELL_ID} tone="steam" delta="diagnosable fault" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[360px_1fr]">
        <Panel title="Walkthrough" subtitle="Click a step to see the script" bodyClassName="p-0">
          <div className="divide-y divide-border">
            {STEPS.map((s) => (
              <button
                key={s.n}
                onClick={() => setActive(s.n)}
                className={cn(
                  "flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-secondary/60",
                  active === s.n && "border-l-2 border-primary bg-secondary/70",
                )}
              >
                <span
                  className={cn(
                    "metric-num mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-sm border text-[10px]",
                    done.includes(s.n) ? "border-ok bg-ok/15 text-ok" : "border-border text-muted-foreground",
                  )}
                >
                  {done.includes(s.n) ? "✓" : s.n}
                </span>
                <span>
                  <span className="block text-xs">{s.title}</span>
                  <span className="metric-num mt-0.5 block text-[10px] text-muted-foreground">{s.minutes}</span>
                </span>
              </button>
            ))}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel
            title={`Step ${step.n} · ${step.title}`}
            subtitle={step.minutes}
            right={
              <Button
                size="sm"
                variant={done.includes(step.n) ? "outline" : "default"}
                onClick={() =>
                  setDone((d) => (d.includes(step.n) ? d.filter((x) => x !== step.n) : [...d, step.n]))
                }
              >
                {done.includes(step.n) ? "Mark incomplete" : "Mark complete"}
              </Button>
            }
          >
            <div className="rounded-md border border-primary/30 bg-primary/8 p-3">
              <div className="label-caps text-primary">What to say</div>
              <p className="mt-1.5 text-xs leading-relaxed">{step.say}</p>
            </div>

            <div className="mt-4">
              <div className="label-caps">What to point at</div>
              <ul className="mt-1.5 space-y-1.5">
                {step.look.map((l) => (
                  <li key={l} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" />
                    {l}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild size="sm">
                {step.search ? (
                  <Link to={step.to} search={step.search as never}>
                    {step.cta}
                  </Link>
                ) : (
                  <Link to={step.to}>{step.cta}</Link>
                )}
              </Button>
              {step.n < STEPS.length && (
                <Button size="sm" variant="outline" onClick={() => setActive(step.n + 1)}>
                  Next step →
                </Button>
              )}
              {step.n > 1 && (
                <Button size="sm" variant="ghost" onClick={() => setActive(step.n - 1)}>
                  ← Previous
                </Button>
              )}
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="The one-sentence pitch">
              <p className="text-xs leading-relaxed text-muted-foreground">
                WellTwin AI is a well-to-surface digital twin that decides where the next tonne of steam
                and the next pump set-point should go on a heavy-oil CSS field — and shows its reasoning
                clearly enough that an engineer can overrule it.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                The demonstrable claim is the workflow, not the numbers: detect, diagnose, explain,
                simulate, recommend, approve, record.
              </p>
            </Panel>
            <Panel title="Likely questions">
              {[
                ["Is this real Oil India data?", "No. Every value comes from a deterministic synthetic engine written for this prototype."],
                ["Is the physics rigorous?", "It is physics-inspired and intentionally reduced-order. A production system would need calibrated reservoir and rod-dynamics models."],
                ["What would deployment need?", "Historian integration, sensor calibration, model validation against measured cycles, and management of change."],
                ["What is genuinely built?", "The twin, simulator, optimiser, risk models, explainability and the full operator workflow — all running in the browser."],
              ].map(([q, a]) => (
                <div key={q} className="border-b border-border/60 py-2.5 last:border-0">
                  <div className="text-xs text-foreground">{q}</div>
                  <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{a}</div>
                </div>
              ))}
            </Panel>
          </div>

          <Disclaimer>
            Everything in this walkthrough is a demonstration on synthetic data. All modelled uplift
            figures are illustrative, and independent engineering validation and field calibration are
            required before any set-point shown here is considered for real operations.
          </Disclaimer>
        </div>
      </div>
    </AppShell>
  );
}
