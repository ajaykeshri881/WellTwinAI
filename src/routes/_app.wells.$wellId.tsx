import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppShell } from "@/components/welltwin/app-shell";
import { BandChart, CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { TwinSchematic } from "@/components/welltwin/twin-schematic";
import {
  DataRow,
  Disclaimer,
  Kpi,
  Meter,
  Panel,
  RiskPill,
  SeverityPill,
  StatusPill,
} from "@/components/welltwin/primitives";
import { cycleHistory, forecast, getWell, series } from "@/lib/demo/wells";
import { ALERTS, MAINTENANCE, RECOMMENDATIONS } from "@/lib/demo/ops";
import { defaultInputs, simulate } from "@/lib/demo/twin";
import { fmtDate, fmtInt } from "@/lib/demo/formats";

export const Route = createFileRoute("/_app/wells/$wellId")({
  loader: ({ params }) => {
    const well = getWell(params.wellId);
    if (!well) throw notFound();
    return { wellId: well.id };
  },
  head: ({ params }) => ({
    meta: [
      { title: `${params.wellId} — Well detail | WellTwin AI` },
      {
        name: "description",
        content: `Synthetic well file for ${params.wellId}: production trend, CSS cycle position, rod pump condition, twin output, alerts and work orders.`,
      },
      { property: "og:title", content: `${params.wellId} — Well detail | WellTwin AI` },
      { property: "og:description", content: `Complete synthetic well record and digital-twin state for ${params.wellId}.` },
    ],
  }),
  component: WellDetail,
});

function WellDetail() {
  const { wellId } = Route.useLoaderData();
  const w = getWell(wellId)!;
  const oil = series(w.id, "oil", 90);
  const wc = series(w.id, "water", 90);
  const fill = series(w.id, "fillage", 90);
  const load = series(w.id, "load", 90);
  const prod = oil.map((d, i) => ({ day: d.day, oil: d.value, waterCut: wc[i]!.value }));
  const pump = fill.map((d, i) => ({ day: d.day, fillage: d.value, load: load[i]!.value }));
  const fc = forecast(w.id, 30);
  const twin = simulate(w.id, defaultInputs(w.id));
  const alerts = ALERTS.filter((a) => a.wellId === w.id);
  const jobs = MAINTENANCE.filter((m) => m.wellId === w.id);
  const recs = RECOMMENDATIONS.filter((r) => r.wellId === w.id);
  const cycles = cycleHistory(w.id);
  const mode = w.status === "steaming" ? "injection" : w.status === "soaking" ? "soak" : "production";

  return (
    <AppShell
      title={`${w.id} · well file`}
      subtitle={`${w.pad} · ${w.depthM} m · ${w.apiGravity}° API · ${fmtInt(w.viscosityCp)} cP base viscosity — synthetic record`}
      actions={
        <>
          <Button asChild variant="outline" size="sm">
            <Link to="/wells">← All wells</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/digital-twin" search={{ well: w.id }}>
              Digital twin
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/simulator" search={{ well: w.id }}>
              Simulate
            </Link>
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Oil rate" value={w.oilRateBopd} unit="bopd" delta={`target ${w.targetRateBopd}`} tone="default" />
        <Kpi label="Water cut" value={w.waterCutPct} unit="%" />
        <Kpi label="SOR" value={w.sor} unit="t/bbl" tone="steam" />
        <Kpi label="Pump fillage" value={w.srp.fillagePct} unit="%" tone={w.srp.fillagePct < 65 ? "crit" : "ok"} />
        <Kpi label="Rod loading" value={w.srp.rodStressPct} unit="%" tone={w.srp.rodStressPct > 80 ? "warn" : "ok"} />
        <Kpi label="Risk score" value={w.riskScore} delta={w.risk} tone={w.risk === "high" ? "crit" : w.risk === "medium" ? "warn" : "ok"} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusPill status={w.status} />
        <RiskPill risk={w.risk} score={w.riskScore} />
        <span className="metric-num rounded-sm border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
          Cycle #{w.cycleNumber} · day {w.cycleDay} of {w.cycleLengthDays}
        </span>
        <span className="metric-num rounded-sm border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
          Next CSS due in {w.nextCssDueDays} d
        </span>
        <span className="metric-num rounded-sm border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
          Last steam {fmtDate(w.lastSteamDate)}
        </span>
      </div>

      <Tabs defaultValue="overview" className="mt-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="twin">Twin</TabsTrigger>
          <TabsTrigger value="srp">Rod pump</TabsTrigger>
          <TabsTrigger value="cycles">Cycles</TabsTrigger>
          <TabsTrigger value="actions">Alerts & work</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <Panel title="Production history" subtitle="90-day synthetic trace">
              <TrendChart
                data={prod}
                xKey="day"
                height={240}
                lines={[
                  { key: "oil", name: "Oil (bopd)", color: CHART_COLORS.oil },
                  { key: "waterCut", name: "Water cut (%)", color: CHART_COLORS.water },
                ]}
              />
            </Panel>
            <Panel title="Well and reservoir properties">
              <DataRow label="Pad" value={w.pad} />
              <DataRow label="Total depth" value={`${w.depthM} m`} />
              <DataRow label="Oil gravity" value={`${w.apiGravity}° API`} />
              <DataRow label="Reservoir temperature" value={`${w.reservoirTempC} °C`} />
              <DataRow label="Base viscosity" value={`${fmtInt(w.viscosityCp)} cP`} />
              <DataRow label="Wellhead temperature" value={`${w.wellheadTempC} °C`} />
              <DataRow label="Wellhead pressure" value={`${w.wellheadPressureBar} bar`} />
              <DataRow label="Gas-oil ratio" value={`${w.gorScfStb} scf/stb`} />
              <DataRow label="Cumulative oil" value={`${fmtInt(w.cumOilBbl)} bbl`} />
              <DataRow label="Cumulative steam" value={`${fmtInt(w.cumSteamTonnes)} t`} />
            </Panel>
          </div>

          <Panel title="Rate forecast" subtitle="30-day P10 / P50 / P90 from the synthetic forecaster">
            <BandChart data={fc} height={220} />
            <div className="mt-3">
              <Disclaimer />
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="twin" className="mt-4 space-y-4">
          <Panel title="Well-to-surface twin" subtitle={`Mode: ${mode} · synthetic state`}>
            <TwinSchematic
              well={w}
              fillagePct={w.srp.fillagePct}
              steamTempC={mode === "injection" ? 248 : w.wellheadTempC}
              rodStressPct={w.srp.rodStressPct}
              mode={mode}
            />
          </Panel>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Twin output at current design" subtitle="Baseline operating point">
              <DataRow label="Modelled peak rate" value={`${twin.peakOilRate} bopd`} />
              <DataRow label="Modelled average rate" value={`${twin.avgOilRate} bopd`} />
              <DataRow label="Cycle oil" value={`${fmtInt(twin.cycleOilBbl)} bbl`} />
              <DataRow label="Cycle length" value={`${twin.cycleDays} d`} />
              <DataRow label="Steam-oil ratio" value={twin.sor} />
              <DataRow label="Energy per barrel" value={`${twin.energyPerBbl} GJ`} />
              <DataRow label="Heat efficiency" value={`${twin.heatEfficiencyPct}%`} />
              <DataRow label="Model confidence" value={`${twin.confidencePct}%`} />
            </Panel>
            <Panel title="Modelled vs measured" subtitle="Residual view — how much to trust the twin here">
              {[
                { l: "Oil rate", m: w.oilRateBopd, t: twin.avgOilRate, u: "bopd" },
                { l: "Pump fillage", m: w.srp.fillagePct, t: twin.fillagePct, u: "%" },
                { l: "Water cut", m: w.waterCutPct, t: twin.waterCutPct, u: "%" },
                { l: "Rod loading", m: w.srp.rodStressPct, t: twin.rodStressPct, u: "%" },
                { l: "SOR", m: w.sor, t: twin.sor, u: "" },
              ].map((r) => {
                const diff = Math.round((r.t - r.m) * 10) / 10;
                return (
                  <div key={r.l} className="border-b border-border/60 py-2 last:border-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{r.l}</span>
                      <span className="metric-num text-xs">
                        measured {r.m}{r.u} · twin {r.t}{r.u}
                        <span className={diff === 0 ? "" : Math.abs(diff) > r.m * 0.2 ? " text-warn" : " text-ok"}>
                          {" "}({diff >= 0 ? "+" : ""}{diff})
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })}
              <div className="mt-3">
                <Disclaimer>
                  Residuals here are synthetic. In a real deployment this panel would be the gate for
                  whether a twin recommendation on this well is trustworthy enough to action.
                </Disclaimer>
              </div>
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="srp" className="mt-4 space-y-4">
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <Panel title="Pump condition trend" subtitle="Fillage and motor load, 90 days">
              <TrendChart
                data={pump}
                xKey="day"
                height={240}
                refLine={{ y: 65, label: "fillage floor" }}
                lines={[
                  { key: "fillage", name: "Fillage (%)", color: CHART_COLORS.ok },
                  { key: "load", name: "Motor load (%)", color: CHART_COLORS.warn },
                ]}
              />
            </Panel>
            <Panel title="Lift configuration">
              <DataRow label="Pump speed" value={`${w.srp.spm} SPM`} />
              <DataRow label="Stroke length" value={`${w.srp.strokeLengthIn} in`} />
              <DataRow label="Pump setting depth" value={`${w.srp.pumpDepthM} m`} />
              <DataRow label="Fluid level" value={`${w.srp.fluidLevelM} m`} />
              <DataRow label="Runtime" value={`${w.srp.runtimePct}%`} />
              <DataRow label="Days since last failure" value={w.srp.lastFailureDays} />
              <div className="mt-4 space-y-3">
                <Meter label="Fillage" value={w.srp.fillagePct} tone={w.srp.fillagePct < 65 ? "crit" : "ok"} />
                <Meter label="Rod loading" value={w.srp.rodStressPct} tone={w.srp.rodStressPct > 80 ? "crit" : "warn"} />
                <Meter label="Motor load" value={w.srp.motorLoadPct} tone="steam" />
                <Meter label="Health score" value={w.healthScore} tone={w.healthScore > 70 ? "ok" : "warn"} />
              </div>
            </Panel>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/srp-optimisation" search={{ well: w.id }}>
              Open SRP optimisation for {w.id}
            </Link>
          </Button>
        </TabsContent>

        <TabsContent value="cycles" className="mt-4 space-y-4">
          <Panel title="CSS cycle history" subtitle={`${cycles.length} completed synthetic cycles`} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    {["Cycle", "Start", "Injection d", "Soak d", "Steam t", "Oil bbl", "SOR", "Peak bopd", "Outcome"].map((h) => (
                      <th key={h} className="px-4 py-2 label-caps">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cycles.map((c) => (
                    <tr key={c.cycle} className="border-b border-border/60 last:border-0">
                      <td className="metric-num px-4 py-2.5 text-xs text-primary">#{c.cycle}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{fmtDate(c.startDate)}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{c.injectionDays}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{c.soakDays}</td>
                      <td className="metric-num px-4 py-2.5 text-xs text-steam">{fmtInt(c.steamTonnes)}</td>
                      <td className="metric-num px-4 py-2.5 text-xs text-oil">{fmtInt(c.oilBbl)}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{c.sor}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{c.peakRate}</td>
                      <td className="px-4 py-2.5 text-xs text-muted-foreground">{c.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="actions" className="mt-4 grid gap-4 lg:grid-cols-3">
          <Panel title="Alerts" subtitle={`${alerts.length} for this well`} bodyClassName="p-0">
            {alerts.length === 0 ? (
              <p className="p-4 text-xs text-muted-foreground">No open alerts on this well.</p>
            ) : (
              <div className="divide-y divide-border">
                {alerts.map((a) => (
                  <div key={a.id} className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <SeverityPill severity={a.severity} />
                      <span className="metric-num text-[11px] text-muted-foreground">{a.id}</span>
                    </div>
                    <div className="mt-1.5 text-xs">{a.title}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{a.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Recommendations" bodyClassName="p-0">
            {recs.length === 0 ? (
              <p className="p-4 text-xs text-muted-foreground">No twin recommendation outstanding for this well.</p>
            ) : (
              <div className="divide-y divide-border">
                {recs.map((r) => (
                  <div key={r.id} className="px-4 py-3">
                    <div className="metric-num text-[11px] text-muted-foreground">{r.id} · {r.confidencePct}% confidence</div>
                    <div className="mt-1 text-xs">{r.headline}</div>
                    <Button asChild variant="link" size="sm" className="mt-1 h-auto p-0">
                      <Link to="/recommendations">Review workflow →</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Work orders" bodyClassName="p-0">
            {jobs.length === 0 ? (
              <p className="p-4 text-xs text-muted-foreground">No work orders raised.</p>
            ) : (
              <div className="divide-y divide-border">
                {jobs.map((m) => (
                  <div key={m.id} className="px-4 py-3">
                    <div className="metric-num text-[11px] text-muted-foreground">
                      {m.id} · {m.type} · {m.crew}
                    </div>
                    <div className="mt-1 text-xs">{m.task}</div>
                    <div className="metric-num mt-1 text-[11px] text-warn">
                      due in {m.dueDays} d · {m.hours} h
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
