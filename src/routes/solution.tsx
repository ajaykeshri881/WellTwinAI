import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/welltwin/public-shell";
import { Disclaimer, Panel, SectionHeading } from "@/components/welltwin/primitives";
import { BarsChart, CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { HERO_WELL_ID } from "@/lib/demo/wells";
import { defaultInputs, simulate, sweep } from "@/lib/demo/twin";

export const Route = createFileRoute("/solution")({
  head: () => ({
    meta: [
      { title: "Solution — How WellTwin AI models steam cycles and rod pumps" },
      {
        name: "description",
        content:
          "The modelling approach behind WellTwin AI: heat delivery, soak mobility, inflow, pump displacement, rod loading, and the guarded recommendation workflow that sits on top.",
      },
      { property: "og:title", content: "Solution — How WellTwin AI models steam cycles and rod pumps" },
      {
        property: "og:description",
        content:
          "A transparent reduced-order surrogate from steam design to surface, with guardrails, explainability and scenario comparison.",
      },
    ],
  }),
  component: SolutionPage,
});

function SolutionPage() {
  const base = defaultInputs(HERO_WELL_ID);
  const soakSweep = sweep(HERO_WELL_ID, base, "soakDays", 2, 14, 13);
  const steamSweep = sweep(HERO_WELL_ID, base, "steamTonnes", 600, 2400, 10);
  const out = simulate(HERO_WELL_ID, base);

  return (
    <PublicShell>
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <SectionHeading
            eyebrow="Solution"
            title="A transparent surrogate, not a black box."
            description="The twin is deliberately built from interpretable pieces. Every output can be traced back to a physical assumption an engineer can argue with, which matters more in a prototype than raw accuracy."
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-10 px-4 py-14">
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            {
              step: "01",
              t: "Heat delivery",
              b: "Injected tonnage and steam temperature give an enthalpy budget. A heat-efficiency term penalises depth and rewards a shorter, higher-rate injection window, because a slow injection loses more heat to overburden and thief zones.",
              tags: ["Cycle tonnage", "Injection rate", "Steam temperature", "Depth"],
            },
            {
              step: "02",
              t: "Soak and mobility",
              b: "Viscosity reduction follows a saturating curve in soak duration: strong gains in the first days, negligible after roughly a week, with an explicit penalty for deferred production beyond that.",
              tags: ["Soak days", "Viscosity", "Deferred oil"],
            },
            {
              step: "03",
              t: "Inflow and decline",
              b: "Peak rate scales sub-linearly with cycle size, then declines exponentially from soak exit. Cycle length is itself a function of the design rather than a fixed calendar rule.",
              tags: ["Peak rate", "Decline", "Cycle length"],
            },
            {
              step: "04",
              t: "Lift envelope",
              b: "Theoretical pump displacement from speed and stroke is compared against inflow. The ratio gives fillage; the pair gives rod loading. Over-pumping is therefore visible as a modelled quantity, not a hunch.",
              tags: ["SPM", "Stroke", "Fillage", "Rod stress"],
            },
            {
              step: "05",
              t: "Risk and economics",
              b: "Failure risk rises with rod loading and with sustained low fillage. Net value nets illustrative oil revenue against steam cost and a risk charge, so a scenario that pumps hard for marginal oil scores poorly.",
              tags: ["Failure risk", "Steam cost", "Net value"],
            },
            {
              step: "06",
              t: "Guardrails and assurance",
              b: "Any recommendation carries guardrails, a confidence figure, feature-level explanation and an accept/defer/reject audit trail. Data-quality and drift screens sit alongside so a stale tag cannot silently drive advice.",
              tags: ["Guardrails", "Explainability", "Drift", "Audit"],
            },
          ].map((s) => (
            <Panel key={s.step}>
              <div className="metric-num text-2xl text-border">{s.step}</div>
              <h3 className="mt-2 text-sm font-semibold">{s.t}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.b}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.tags.map((t) => (
                  <span key={t} className="rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {t}
                  </span>
                ))}
              </div>
            </Panel>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Soak duration is not free"
            subtitle={`Sensitivity sweep on ${HERO_WELL_ID}, all other inputs held at baseline`}
          >
            <TrendChart
              data={soakSweep}
              xKey="x"
              height={230}
              lines={[
                { key: "oil", name: "Avg oil (bopd)", color: CHART_COLORS.oil },
                { key: "net", name: "Net value (₹ lakh)", color: CHART_COLORS.ok },
              ]}
            />
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Mobility gain saturates near day seven. Past that, the model still shows a small rate
              benefit but net value falls because production is deferred without a matching gain.
            </p>
          </Panel>

          <Panel title="More steam is not linearly more oil" subtitle="Cycle tonnage sweep against steam-oil ratio">
            <BarsChart
              data={steamSweep}
              xKey="x"
              height={230}
              bars={[
                { key: "oil", name: "Avg oil (bopd)", color: CHART_COLORS.oil },
                { key: "sor", name: "SOR", color: CHART_COLORS.steam },
              ]}
            />
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Peak rate scales with roughly the 0.6 power of cycle size, so steam-oil ratio degrades
              steadily as tonnage grows. This is the mechanism behind the steam-trim recommendations
              inside the demo.
            </p>
          </Panel>
        </div>

        <Panel title={`Baseline twin output · ${HERO_WELL_ID}`} subtitle="Deterministic result for the default operating point">
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Peak rate", `${out.peakOilRate} bopd`],
              ["Cycle oil", `${out.cycleOilBbl.toLocaleString("en-IN")} bbl`],
              ["Cycle length", `${out.cycleDays} d`],
              ["SOR", `${out.sor}`],
              ["Fillage", `${out.fillagePct}%`],
              ["Confidence", `${out.confidencePct}%`],
            ].map(([l, v]) => (
              <div key={l} className="rounded-md border border-border bg-card px-3 py-2.5">
                <div className="label-caps">{l}</div>
                <div className="metric-num mt-1 text-lg">{v}</div>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Disclaimer>
              These figures come from a simplified, uncalibrated surrogate running on synthetic data.
              They exist to demonstrate a decision workflow. Any real deployment would require
              history matching against measured cycle data, sensor validation, and formal engineering
              sign-off with management of change.
            </Disclaimer>
          </div>
        </Panel>

        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/login">Try the simulator</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/architecture">See the architecture</Link>
          </Button>
        </div>
      </section>
    </PublicShell>
  );
}
