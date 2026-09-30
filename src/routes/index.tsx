import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Activity, Cpu, Droplets, Flame, GaugeCircle, LineChart, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/welltwin/public-shell";
import { Panel, SectionHeading, Kpi, Disclaimer } from "@/components/welltwin/primitives";
import { FieldMap } from "@/components/welltwin/field-map";
import { TrendChart, CHART_COLORS } from "@/components/welltwin/charts";
import { fieldKpis, series, HERO_WELL_ID } from "@/lib/demo/wells";
import { baselineScenarios } from "@/lib/demo/twin";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WellTwin AI — Digital Twin for CSS & SRP Heavy Oil Operations" },
      {
        name: "description",
        content:
          "WellTwin AI is a synthetic-data prototype of a well-to-surface digital twin that optimises cyclic steam stimulation and sucker rod pump operations for heavy oil wells. Built for SIH problem statement 26120.",
      },
      { property: "og:title", content: "WellTwin AI — Digital Twin for CSS & SRP Heavy Oil Operations" },
      {
        property: "og:description",
        content:
          "Simulate steam cycles, tune rod pump set-points and compare scenarios in a control-room grade prototype. Demonstration only, synthetic data.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const k = fieldKpis();
  const oil = series(HERO_WELL_ID, "oil", 60);
  const steam = series(HERO_WELL_ID, "steam", 60);
  const merged = oil.map((d, i) => ({ day: d.day, oil: d.value, steam: steam[i]!.value }));
  const [base, opt] = baselineScenarios(HERO_WELL_ID);

  return (
    <PublicShell>
      {/* ---------------- Hero ---------------- */}
      <section className="panel-grid border-b border-border">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-sm border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">
              SIH problem statement 26120
            </div>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              A well-to-surface digital twin for{" "}
              <span className="text-primary">cyclic steam</span> and{" "}
              <span className="text-steam">rod pump</span> operations.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Heavy oil wells lose value in the gap between the steam cycle and the lift system.
              WellTwin AI couples a reduced-order reservoir-heating model to a rod-pump model so an
              operator can test a steam design and a pump set-point together, before committing a
              cycle. This build is a demonstration on deterministic synthetic data, framed around the
              Baghewala heavy-oil context of Oil India Limited.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/login">
                  Open the demo <ArrowRight className="ml-1.5 size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/solution">How it works</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link to="/architecture">Architecture</Link>
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4 font-mono text-[11px] text-muted-foreground">
              <span>12 synthetic wells · demo well {HERO_WELL_ID}</span>
            </div>
          </div>

          <Panel title="Field overview · synthetic" subtitle="Deterministic mock telemetry, refreshed from a fixed seed">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Kpi label="Oil rate" value={k.oilRate} unit="bopd" tone="default" />
              <Kpi label="Field SOR" value={k.fieldSor} unit="t/bbl" tone="steam" />
              <Kpi label="Water cut" value={k.avgWaterCut} unit="%" />
              <Kpi label="Wells online" value={`${k.online}/${k.wells}`} />
              <Kpi label="High risk" value={k.highRisk} tone="crit" />
              <Kpi label="Modelled uplift" value={`${k.modelledUplift}%`} tone="ok" />
            </div>
            <div className="mt-4">
              <div className="label-caps mb-2">{HERO_WELL_ID} · oil rate vs steam, 60 days</div>
              <TrendChart
                data={merged}
                xKey="day"
                height={170}
                lines={[
                  { key: "oil", name: "Oil (bopd)", color: CHART_COLORS.oil },
                  { key: "steam", name: "Steam (t/d)", color: CHART_COLORS.steam },
                ]}
              />
            </div>
          </Panel>
        </div>
      </section>

      {/* ---------------- Problem ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeading
          eyebrow="The problem"
          title="CSS and SRP are optimised separately, so the well is optimised by nobody."
          description="In cyclic steam stimulation the reservoir is heated in campaigns; in artificial lift the pump runs continuously against a moving inflow. Decisions on each side are usually taken by different teams on different timescales, using spreadsheets and last-cycle intuition."
        />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Flame,
              title: "Steam is spent, not designed",
              body: "Cycle volume, injection rate and soak duration are often carried forward from the previous cycle. The last quarter of injected steam frequently buys very little incremental oil, which shows up as a rising steam-oil ratio.",
            },
            {
              icon: GaugeCircle,
              title: "Pumps fight a moving target",
              body: "Inflow after a steam cycle rises then declines. A fixed pump speed over-pumps late in the cycle: fillage collapses, rod loading climbs and failures follow, and the loss is mis-read as reservoir depletion.",
            },
            {
              icon: ShieldAlert,
              title: "No safe place to test a change",
              body: "There is no cheap way to ask what happens if steam is cut 20% and soak extended two days. Every experiment is a real cycle on a real well, so practice ossifies.",
            },
          ].map((c) => (
            <Panel key={c.title}>
              <c.icon className="size-5 text-primary" />
              <h3 className="mt-3 text-sm font-semibold">{c.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{c.body}</p>
            </Panel>
          ))}
        </div>
      </section>

      {/* ---------------- Approach ---------------- */}
      <section className="border-y border-border bg-panel/60">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <SectionHeading
            eyebrow="The approach"
            title="One twin, from reservoir heat to surface separator."
            description="The prototype keeps a single connected model of the well: heat delivered by the steam cycle, mobility gained during soak, inflow to the pump, and the lift envelope of the rod string. Change any input and the whole chain responds."
          />
          <div className="mt-8 grid gap-4 lg:grid-cols-4">
            {[
              { icon: Flame, t: "Steam design", b: "Cycle tonnage, injection rate, steam temperature and soak days." },
              { icon: Droplets, t: "Reservoir response", b: "Heat penetration, viscosity reduction, peak rate and decline shape." },
              { icon: Activity, t: "Lift envelope", b: "Pump displacement vs inflow, fillage, rod loading, failure risk." },
              { icon: LineChart, t: "Decision output", b: "Scenario comparison, guarded recommendation, expected uplift." },
            ].map((s, i) => (
              <Panel key={s.t}>
                <div className="flex items-center justify-between">
                  <s.icon className="size-5 text-steam" />
                  <span className="metric-num text-lg text-border">0{i + 1}</span>
                </div>
                <h3 className="mt-3 text-sm font-semibold">{s.t}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.b}</p>
              </Panel>
            ))}
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <Panel title="Schematic field view" subtitle="Click any well inside the demo to open its twin">
              <FieldMap height={300} />
            </Panel>
            <Panel title={`Scenario comparison · ${HERO_WELL_ID}`} subtitle="Baseline practice vs twin-optimised set-point">
              <div className="space-y-2">
                {[
                  { l: "Average oil rate", a: `${base!.outputs.avgOilRate} bopd`, b: `${opt!.outputs.avgOilRate} bopd` },
                  { l: "Steam-oil ratio", a: base!.outputs.sor, b: opt!.outputs.sor },
                  { l: "Pump fillage", a: `${base!.outputs.fillagePct}%`, b: `${opt!.outputs.fillagePct}%` },
                  { l: "Failure risk", a: `${base!.outputs.failureRiskPct}%`, b: `${opt!.outputs.failureRiskPct}%` },
                  { l: "Energy per bbl", a: `${base!.outputs.energyPerBbl} GJ`, b: `${opt!.outputs.energyPerBbl} GJ` },
                ].map((r) => (
                  <div key={r.l} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-border/60 py-1.5 last:border-0">
                    <span className="text-xs text-muted-foreground">{r.l}</span>
                    <span className="metric-num text-xs text-muted-foreground">{r.a}</span>
                    <span className="metric-num text-xs text-ok">{r.b}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <Disclaimer />
              </div>
            </Panel>
          </div>
        </div>
      </section>

      {/* ---------------- Capabilities ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeading
          eyebrow="Inside the demo"
          title="Eighteen working screens, built like a control room."
          description="Signing in opens the operational product: situational awareness, the twin, the simulator, and the assurance layer that keeps a model honest."
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Command Center", "Field KPIs, schematic map, live alert feed and today's recommendations."],
            ["Digital Twin", "Well-to-surface schematic with modelled vs measured channels for BGW-08."],
            ["What-If Simulator", "Move steam, soak and pump inputs; compare up to three saved scenarios."],
            ["CSS Operations", "Injection / soak / production phase board with steam accounting."],
            ["SRP Optimisation", "Pump envelope, fillage map and rod-loading guardrails."],
            ["Predictions", "P10/P50/P90 rate forecast and 30-day failure risk by well."],
            ["Optimisation Centre", "Field-wide ranked opportunity list under a steam constraint."],
            ["Operator Recommendation", "Accept, defer or reject with rationale, guardrails and an audit trail."],
            ["Alerts & Risk", "Severity triage, acknowledgement and a likelihood/impact matrix."],
            ["Maintenance", "Predictive work orders with crew, hours and deferral risk."],
            ["CSS Cycle History", "Cycle-by-cycle steam, oil, SOR and outcome versus plan."],
            ["Reports", "Preview and download a plain-text cycle, health or business-case report."],
            ["Data & Model Health", "Tag coverage, freshness, staleness and drift by model."],
            ["Model Explainability", "Feature contributions behind each flagged diagnosis."],
            ["Judge Demo", "A guided five-minute path through the full story."],
          ].map(([t, b]) => (
            <div key={t} className="rounded-md border border-border bg-card p-3.5">
              <h3 className="text-[13px] font-semibold">{t}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="border-t border-border bg-panel">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Walk the full operator journey.</h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Sign in with the demo account and follow the guided judge path from a field alert to an
              accepted, guard-railed recommendation on {HERO_WELL_ID}.
            </p>
          </div>
          <div className="flex gap-3">
            <Button asChild size="lg">
              <Link to="/login">
                <Cpu className="mr-1.5 size-4" /> Enter WellTwin AI
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/about">About this build</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
