import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { RotateCcw, Save, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AppShell } from "@/components/welltwin/app-shell";
import { CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { Disclaimer, Kpi, Panel } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS, getWell } from "@/lib/demo/wells";
import {
  defaultInputs,
  optimisedInputs,
  simulate,
  sweep,
  type TwinInputs,
  type TwinOutputs,
} from "@/lib/demo/twin";
import { fmtInt, signed } from "@/lib/demo/formats";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ well: z.string().optional() });

export const Route = createFileRoute("/_app/simulator")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "What-If Simulator — WellTwin AI scenario comparison" },
      {
        name: "description",
        content:
          "Move steam volume, temperature, injection rate, soak days, pump speed and stroke length, then compare saved scenarios on oil rate, steam-oil ratio, failure risk and net value.",
      },
      { property: "og:title", content: "What-If Simulator — WellTwin AI" },
      {
        property: "og:description",
        content: "Test a steam design and a pump set-point together before committing a cycle. Synthetic demo.",
      },
    ],
  }),
  component: SimulatorPage,
});

interface Saved {
  id: string;
  name: string;
  inputs: TwinInputs;
  outputs: TwinOutputs;
}

const CONTROLS: {
  key: keyof TwinInputs;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  group: "CSS" | "SRP";
  note: string;
}[] = [
  { key: "steamTonnes", label: "Cycle steam volume", unit: "t", min: 400, max: 2600, step: 20, group: "CSS", note: "Total tonnage injected this cycle" },
  { key: "steamTempC", label: "Steam temperature", unit: "°C", min: 200, max: 300, step: 1, group: "CSS", note: "At the wellhead, assumed saturated" },
  { key: "injectionRateTpd", label: "Injection rate", unit: "t/d", min: 50, max: 220, step: 2, group: "CSS", note: "Higher rate shortens the injection window" },
  { key: "soakDays", label: "Soak duration", unit: "d", min: 1, max: 16, step: 1, group: "CSS", note: "Mobility gain saturates near day seven" },
  { key: "spm", label: "Pump speed", unit: "SPM", min: 2, max: 11, step: 0.1, group: "SRP", note: "Drives displacement and rod loading" },
  { key: "strokeLengthIn", label: "Stroke length", unit: "in", min: 40, max: 168, step: 2, group: "SRP", note: "Longer stroke fills better at lower speed" },
  { key: "pumpDepthM", label: "Pump setting depth", unit: "m", min: 350, max: 950, step: 10, group: "SRP", note: "Deeper setting increases rod load" },
  { key: "chokePct", label: "Choke opening", unit: "%", min: 20, max: 100, step: 1, group: "SRP", note: "Surface back-pressure control" },
];

function SimulatorPage() {
  const { well: wellParam } = Route.useSearch();
  const [wellId, setWellId] = useState(wellParam ?? HERO_WELL_ID);
  const w = getWell(wellId) ?? getWell(HERO_WELL_ID)!;

  const baseline = useMemo(() => defaultInputs(w.id), [w.id]);
  const [inputs, setInputs] = useState<TwinInputs>(baseline);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [sweepKey, setSweepKey] = useState<keyof TwinInputs>("soakDays");

  const out = simulate(w.id, inputs);
  const baseOut = simulate(w.id, baseline);

  const sweepCtl = CONTROLS.find((c) => c.key === sweepKey)!;
  const sweepData = sweep(w.id, inputs, sweepKey, sweepCtl.min, sweepCtl.max, 12);

  const profileCompare = out.profile.map((p, i) => ({
    day: p.day,
    scenario: p.rate,
    baseline: baseOut.profile[i]?.rate ?? 0,
  }));

  function set(key: keyof TwinInputs, value: number) {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }

  function resetWell(id: string) {
    setWellId(id);
    setInputs(defaultInputs(id));
    setSaved([]);
  }

  function saveScenario() {
    if (saved.length >= 3) {
      toast.error("Comparison holds three scenarios", { description: "Remove one before saving another." });
      return;
    }
    const id = `SC-${saved.length + 1}`;
    setSaved((s) => [...s, { id, name: `Scenario ${saved.length + 1}`, inputs: { ...inputs }, outputs: out }]);
    toast.success(`${id} saved to comparison`);
  }

  const rows: { label: string; get: (o: TwinOutputs) => string | number; better: "up" | "down" }[] = [
    { label: "Average oil rate (bopd)", get: (o) => o.avgOilRate, better: "up" },
    { label: "Peak oil rate (bopd)", get: (o) => o.peakOilRate, better: "up" },
    { label: "Cycle oil (bbl)", get: (o) => fmtInt(o.cycleOilBbl), better: "up" },
    { label: "Cycle length (d)", get: (o) => o.cycleDays, better: "down" },
    { label: "Steam-oil ratio", get: (o) => o.sor, better: "down" },
    { label: "Energy per bbl (GJ)", get: (o) => o.energyPerBbl, better: "down" },
    { label: "Pump fillage (%)", get: (o) => o.fillagePct, better: "up" },
    { label: "Rod loading (%)", get: (o) => o.rodStressPct, better: "down" },
    { label: "Failure risk (%)", get: (o) => o.failureRiskPct, better: "down" },
    { label: "Net value (₹ lakh)", get: (o) => o.netValueLakh, better: "up" },
    { label: "Confidence (%)", get: (o) => o.confidencePct, better: "up" },
  ];

  return (
    <AppShell
      title="What-If Simulator"
      subtitle={`Move a control and the coupled twin re-solves instantly for ${w.id}. Nothing here writes to any equipment.`}
      actions={
        <>
          <select
            value={w.id}
            onChange={(e) => resetWell(e.target.value)}
            className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
          >
            {WELLS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.id}
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={() => setInputs(baseline)}>
            <RotateCcw className="mr-1.5 size-3.5" /> Reset
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setInputs(optimisedInputs(w.id));
              toast.success("Twin-optimised set-point loaded", {
                description: "Review guardrails before accepting any recommendation.",
              });
            }}
          >
            <Wand2 className="mr-1.5 size-3.5" /> Load optimised
          </Button>
          <Button size="sm" onClick={saveScenario}>
            <Save className="mr-1.5 size-3.5" /> Save scenario
          </Button>
        </>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        {/* ---------- controls ---------- */}
        <div className="space-y-4">
          {(["CSS", "SRP"] as const).map((group) => (
            <Panel
              key={group}
              title={group === "CSS" ? "Steam cycle controls" : "Rod pump controls"}
              subtitle={group === "CSS" ? "Injection design" : "Lift set-point"}
            >
              <div className="space-y-4">
                {CONTROLS.filter((c) => c.group === group).map((c) => {
                  const value = inputs[c.key];
                  const baseValue = baseline[c.key];
                  const delta = Math.round((value - baseValue) * 10) / 10;
                  return (
                    <div key={c.key}>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs text-foreground">{c.label}</span>
                        <span className="metric-num text-xs text-primary">
                          {value} {c.unit}
                        </span>
                      </div>
                      <Slider
                        className="mt-2"
                        value={[value]}
                        min={c.min}
                        max={c.max}
                        step={c.step}
                        onValueChange={(v) => set(c.key, v[0]!)}
                      />
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">{c.note}</span>
                        <span
                          className={cn(
                            "metric-num text-[10px]",
                            delta === 0 ? "text-muted-foreground" : "text-warn",
                          )}
                        >
                          {delta === 0 ? "at baseline" : `${signed(delta)} vs base`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          ))}
        </div>

        {/* ---------- results ---------- */}
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Kpi
              label="Avg oil rate"
              value={out.avgOilRate}
              unit="bopd"
              delta={`${signed(out.avgOilRate - baseOut.avgOilRate)} vs base`}
              tone={out.avgOilRate >= baseOut.avgOilRate ? "ok" : "crit"}
            />
            <Kpi label="SOR" value={out.sor} delta={`${signed(out.sor - baseOut.sor, 2)} vs base`} tone="steam" />
            <Kpi label="Fillage" value={out.fillagePct} unit="%" tone={out.fillagePct < 65 ? "crit" : "ok"} />
            <Kpi label="Rod loading" value={out.rodStressPct} unit="%" tone={out.rodStressPct > 82 ? "crit" : "warn"} />
            <Kpi label="Failure risk" value={out.failureRiskPct} unit="%" tone={out.failureRiskPct > 50 ? "crit" : "warn"} />
            <Kpi
              label="Net value"
              value={out.netValueLakh}
              unit="₹ lakh"
              delta={`${signed(out.netValueLakh - baseOut.netValueLakh)} vs base`}
              tone={out.netValueLakh >= baseOut.netValueLakh ? "ok" : "crit"}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Cycle profile" subtitle="Scenario against baseline practice">
              <TrendChart
                data={profileCompare}
                xKey="day"
                height={230}
                lines={[
                  { key: "scenario", name: "Scenario", color: CHART_COLORS.oil },
                  { key: "baseline", name: "Baseline", color: CHART_COLORS.info },
                ]}
              />
            </Panel>

            <Panel
              title="Sensitivity sweep"
              subtitle="One control varied, everything else held at the current scenario"
              right={
                <select
                  value={sweepKey}
                  onChange={(e) => setSweepKey(e.target.value as keyof TwinInputs)}
                  className="h-7 rounded-sm border border-input bg-secondary px-2 font-mono text-[11px]"
                >
                  {CONTROLS.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              }
            >
              <TrendChart
                data={sweepData}
                xKey="x"
                height={230}
                lines={[
                  { key: "oil", name: "Avg oil (bopd)", color: CHART_COLORS.oil },
                  { key: "net", name: "Net value (₹ lakh)", color: CHART_COLORS.ok },
                  { key: "risk", name: "Failure risk (%)", color: CHART_COLORS.crit },
                ]}
              />
            </Panel>
          </div>

          <Panel
            title="Scenario comparison"
            subtitle={`Baseline, live scenario and ${saved.length} saved of 3`}
            right={
              saved.length > 0 ? (
                <Button variant="ghost" size="sm" onClick={() => setSaved([])}>
                  Clear saved
                </Button>
              ) : undefined
            }
            bodyClassName="p-0"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-2 label-caps">Metric</th>
                    <th className="px-4 py-2 label-caps">Baseline</th>
                    <th className="px-4 py-2 label-caps text-primary">Live scenario</th>
                    {saved.map((s) => (
                      <th key={s.id} className="px-4 py-2 label-caps">
                        <span className="flex items-center gap-2">
                          {s.id}
                          <button
                            className="text-muted-foreground hover:text-crit"
                            onClick={() => setSaved((prev) => prev.filter((x) => x.id !== s.id))}
                            aria-label={`Remove ${s.id}`}
                          >
                            ×
                          </button>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const bv = r.get(baseOut);
                    const lv = r.get(out);
                    const numericBase = typeof bv === "number" ? bv : Number(String(bv).replace(/,/g, ""));
                    const numericLive = typeof lv === "number" ? lv : Number(String(lv).replace(/,/g, ""));
                    const improved =
                      r.better === "up" ? numericLive > numericBase : numericLive < numericBase;
                    const worse = r.better === "up" ? numericLive < numericBase : numericLive > numericBase;
                    return (
                      <tr key={r.label} className="border-b border-border/60 last:border-0">
                        <td className="px-4 py-2 text-xs text-muted-foreground">{r.label}</td>
                        <td className="metric-num px-4 py-2 text-xs">{bv}</td>
                        <td
                          className={cn(
                            "metric-num px-4 py-2 text-xs",
                            improved ? "text-ok" : worse ? "text-crit" : "",
                          )}
                        >
                          {lv}
                        </td>
                        {saved.map((s) => (
                          <td key={s.id} className="metric-num px-4 py-2 text-xs">
                            {r.get(s.outputs)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Twin advisories for this scenario">
              <ul className="space-y-2">
                {out.warnings.map((warning) => (
                  <li
                    key={warning}
                    className="flex gap-2 rounded-sm border border-warn/30 bg-warn/8 px-2.5 py-2 text-[11px] leading-relaxed text-warn"
                  >
                    <span className="mt-1 size-1 shrink-0 rounded-full bg-warn" />
                    {warning}
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to="/recommendations">Take to recommendation workflow</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/explainability">Why this result?</Link>
                </Button>
              </div>
            </Panel>
            <Panel title="Interpretation">
              <p className="text-xs leading-relaxed text-muted-foreground">
                A scenario is only interesting if it moves two things at once: value up and risk down.
                The comparison table colours the live scenario green where it beats baseline on the
                metric's preferred direction. A scenario that lifts rate while pushing rod loading past
                the guardrail is not an improvement, it is borrowed production.
              </p>
              <div className="mt-3">
                <Disclaimer />
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
