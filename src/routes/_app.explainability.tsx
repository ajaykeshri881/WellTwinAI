import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/welltwin/app-shell";
import { CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { DataRow, Disclaimer, Kpi, Meter, Panel } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS, getWell } from "@/lib/demo/wells";
import { explainFillage } from "@/lib/demo/ops";
import { defaultInputs, simulate } from "@/lib/demo/twin";
import { fmtNum, signed } from "@/lib/demo/formats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/explainability")({
  head: () => ({
    meta: [
      { title: "Model Explainability — WellTwin AI reasoning view" },
      {
        name: "description",
        content:
          "Feature contributions behind the pump fillage diagnosis, counterfactual set-point tests and sensitivity curves that show why the twin gives the advice it gives.",
      },
      { property: "og:title", content: "Model Explainability — WellTwin AI reasoning view" },
      { property: "og:description", content: "Why the twin says what it says, in terms an operator can argue with." },
    ],
  }),
  component: ExplainPage,
});

const COUNTERFACTUALS = [
  { label: "Lower pump speed only", patch: { spm: 5.5 } },
  { label: "Longer stroke only", patch: { strokeLengthIn: 120 } },
  { label: "Both (recommended)", patch: { spm: 5.5, strokeLengthIn: 120 } },
  { label: "More steam instead", patch: { steamTonnes: 2200 } },
] as const;

function ExplainPage() {
  const [wellId, setWellId] = useState(HERO_WELL_ID);
  const w = getWell(wellId)!;
  const base = useMemo(() => defaultInputs(w.id), [w.id]);
  const baseline = simulate(w.id, base);
  const contributions = explainFillage(w.id);
  const total = contributions.reduce((s, c) => s + c.contribution, 0);
  const spmCurve = Array.from({ length: 9 }, (_, i) => {
    const x = Number((2.5 + (8 * i) / 8).toFixed(1));
    const o = simulate(w.id, { ...base, spm: x });
    return { x, fillage: o.fillagePct, oil: o.avgOilRate, rod: o.rodStressPct };
  });

  return (
    <AppShell
      title="Model Explainability"
      subtitle="The twin's reasoning, exposed. An operator should be able to disagree with a recommendation on the evidence, not just override it."
      actions={
        <select
          value={wellId}
          onChange={(e) => setWellId(e.target.value)}
          className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
        >
          {WELLS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.id}
            </option>
          ))}
        </select>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Diagnosis" value="Pump-off" delta="not depletion" tone="warn" />
        <Kpi label="Measured fillage" value={w.srp.fillagePct} unit="%" tone={w.srp.fillagePct < 65 ? "crit" : "ok"} />
        <Kpi label="Modelled fillage" value={baseline.fillagePct} unit="%" />
        <Kpi label="Residual" value={signed(baseline.fillagePct - w.srp.fillagePct)} unit="pts" />
        <Kpi label="Model confidence" value={baseline.confidencePct} unit="%" tone="steam" />
        <Kpi label="Features used" value={contributions.length} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Panel
          title="What drives the low-fillage call"
          subtitle="Relative contribution of each feature to the fillage shortfall, normalised to 100%"
        >
          <div className="space-y-3">
            {contributions.map((c) => (
              <div key={c.feature}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs">{c.feature}</span>
                  <span className={cn("metric-num text-xs", c.direction === "up" ? "text-crit" : "text-ok")}>
                    {c.direction === "up" ? "+" : "−"}
                    {fmtNum((c.contribution / total) * 100, 1)}%
                  </span>
                </div>
                <div className="mt-1">
                  <Meter value={(c.contribution / total) * 100} tone={c.direction === "up" ? "crit" : "ok"} />
                </div>
                <div className="metric-num mt-1 text-[10px] text-muted-foreground">{c.note}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Red contributions push fillage down, green ones support it. The two largest terms are rising
            annular fluid level and pump speed — together they describe a pump that is displacing faster
            than the reservoir can refill it. That is why the recommended action reduces speed instead of
            adding steam: no amount of extra heat fixes a lift problem.
          </p>
        </Panel>

        <div className="space-y-4">
          <Panel title="Counterfactual tests" subtitle="What the twin predicts under each alternative action" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    {["Action", "Fillage", "Oil", "Rod load", "Net value"].map((h) => (
                      <th key={h} className="px-4 py-2 label-caps">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border/60">
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">Do nothing (baseline)</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{baseline.fillagePct}%</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{baseline.avgOilRate}</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{baseline.rodStressPct}%</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{baseline.netValueLakh}</td>
                  </tr>
                  {COUNTERFACTUALS.map((cf) => {
                    const o = simulate(w.id, { ...base, ...cf.patch });
                    return (
                      <tr key={cf.label} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                        <td className="px-4 py-2.5 text-xs">{cf.label}</td>
                        <td className={cn("metric-num px-4 py-2.5 text-xs", o.fillagePct >= baseline.fillagePct ? "text-ok" : "text-crit")}>
                          {o.fillagePct}%
                        </td>
                        <td className={cn("metric-num px-4 py-2.5 text-xs", o.avgOilRate >= baseline.avgOilRate ? "text-ok" : "text-crit")}>
                          {o.avgOilRate}
                        </td>
                        <td className={cn("metric-num px-4 py-2.5 text-xs", o.rodStressPct <= baseline.rodStressPct ? "text-ok" : "text-crit")}>
                          {o.rodStressPct}%
                        </td>
                        <td className={cn("metric-num px-4 py-2.5 text-xs", o.netValueLakh >= baseline.netValueLakh ? "text-ok" : "text-crit")}>
                          {o.netValueLakh}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Inputs the diagnosis rests on">
            <DataRow label="Pump speed" value={`${w.srp.spm} SPM`} />
            <DataRow label="Stroke length" value={`${w.srp.strokeLengthIn} in`} />
            <DataRow label="Fluid level" value={`${w.srp.fluidLevelM} m`} />
            <DataRow label="Motor load" value={`${w.srp.motorLoadPct}%`} />
            <DataRow label="Cycle day" value={`${w.cycleDay} of ${w.cycleLengthDays}`} />
            <DataRow label="Water cut" value={`${w.waterCutPct}%`} />
          </Panel>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Sensitivity to pump speed" subtitle="Fillage, oil rate and rod loading across the speed range">
          <TrendChart
            data={spmCurve}
            xKey="x"
            height={240}
            refLine={{ y: 82, label: "rod limit" }}
            lines={[
              { key: "fillage", name: "Fillage (%)", color: CHART_COLORS.ok },
              { key: "oil", name: "Avg oil (bopd)", color: CHART_COLORS.oil },
              { key: "rod", name: "Rod loading (%)", color: CHART_COLORS.crit },
            ]}
          />
        </Panel>

        <Panel title="Limits of this explanation">
          <p className="text-xs leading-relaxed text-muted-foreground">
            The contributions shown are produced by a simplified surrogate on synthetic data, not by a
            calibrated reservoir or full rod-dynamics simulation. They are faithful to the demo model's
            own logic, which is what an explainability screen should be — but the demo model is a
            teaching device.
          </p>
          <ul className="mt-3 space-y-1.5">
            {[
              "No calibrated reservoir simulation behind these numbers",
              "Rod loading is a surrogate, not a measured dynamometer card",
              "Steam quality is assumed, and only periodically sampled in the feed",
              "Independent engineering validation required before field use",
            ].map((t) => (
              <li key={t} className="flex gap-2 text-[11px] leading-relaxed text-warn">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-warn" />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/recommendations" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              Recommendation queue
            </Link>
            <Link to="/simulator" search={{ well: w.id }} className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              Test it yourself
            </Link>
          </div>
          <div className="mt-3">
            <Disclaimer />
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
