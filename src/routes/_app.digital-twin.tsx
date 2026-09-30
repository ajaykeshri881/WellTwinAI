import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/welltwin/app-shell";
import { TwinSchematic } from "@/components/welltwin/twin-schematic";
import { BarsChart, CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { DataRow, Disclaimer, Kpi, Meter, Panel } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS, getWell, series } from "@/lib/demo/wells";
import { defaultInputs, optimisedInputs, simulate } from "@/lib/demo/twin";
import { fmtInt } from "@/lib/demo/formats";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ well: z.string().optional() });

export const Route = createFileRoute("/_app/digital-twin")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Digital Twin — WellTwin AI well-to-surface model" },
      {
        name: "description",
        content:
          "Live synthetic digital twin of a heavy-oil well: reservoir heat, soak mobility, inflow, rod pump lift envelope and surface facilities in one connected model.",
      },
      { property: "og:title", content: "Digital Twin — WellTwin AI well-to-surface model" },
      {
        property: "og:description",
        content: "Inspect the coupled CSS and SRP twin, its modelled channels and its residuals against measured data.",
      },
    ],
  }),
  component: DigitalTwinPage,
});

function DigitalTwinPage() {
  const { well: wellParam } = Route.useSearch();
  const [wellId, setWellId] = useState(wellParam ?? HERO_WELL_ID);
  const [mode, setMode] = useState<"injection" | "soak" | "production">("production");
  const [applyOpt, setApplyOpt] = useState(false);

  const w = getWell(wellId) ?? getWell(HERO_WELL_ID)!;
  const inputs = applyOpt ? optimisedInputs(w.id) : defaultInputs(w.id);
  const out = simulate(w.id, inputs);

  const temp = series(w.id, "temp", 60);
  const fillage = series(w.id, "fillage", 60);
  const channels = temp.map((d, i) => ({ day: d.day, temp: d.value, fillage: fillage[i]!.value }));
  const energySplit = [
    { stage: "Delivered", heat: Math.round(out.energyGj * (out.heatEfficiencyPct / 100)), lost: Math.round(out.energyGj * (1 - out.heatEfficiencyPct / 100)) },
  ];

  return (
    <AppShell
      title="Digital Twin"
      subtitle="One connected model from the heated reservoir zone to the surface separator. The centrepiece of this prototype."
      actions={
        <>
          <select
            value={w.id}
            onChange={(e) => setWellId(e.target.value)}
            className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
          >
            {WELLS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.id}
              </option>
            ))}
          </select>
          <Button asChild size="sm">
            <Link to="/simulator" search={{ well: w.id }}>
              Open simulator
            </Link>
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Modelled rate" value={out.avgOilRate} unit="bopd" tone="default" />
        <Kpi label="Peak rate" value={out.peakOilRate} unit="bopd" tone="oil" />
        <Kpi label="SOR" value={out.sor} tone="steam" />
        <Kpi label="Fillage" value={out.fillagePct} unit="%" tone={out.fillagePct < 65 ? "crit" : "ok"} />
        <Kpi label="Failure risk" value={out.failureRiskPct} unit="%" tone={out.failureRiskPct > 50 ? "crit" : "warn"} />
        <Kpi label="Confidence" value={out.confidencePct} unit="%" tone="ok" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="label-caps">Twin mode</span>
        <div className="flex gap-1 rounded-sm border border-border p-0.5">
          {(["injection", "soak", "production"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                "rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
                mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m}
            </button>
          ))}
        </div>
        <span className="ml-3 label-caps">Set-point</span>
        <div className="flex gap-1 rounded-sm border border-border p-0.5">
          {[
            { k: false, l: "Current" },
            { k: true, l: "Twin-optimised" },
          ].map((o) => (
            <button
              key={o.l}
              onClick={() => setApplyOpt(o.k)}
              className={cn(
                "rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
                applyOpt === o.k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <Panel
          title={`${w.id} · well-to-surface schematic`}
          subtitle="Synthetic twin state. Node highlighting follows the selected mode."
        >
          <TwinSchematic
            well={w}
            fillagePct={out.fillagePct}
            steamTempC={inputs.steamTempC}
            rodStressPct={out.rodStressPct}
            mode={mode}
          />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Twin state vector" subtitle="Inputs driving the current solution">
          <DataRow label="Cycle steam volume" value={`${fmtInt(inputs.steamTonnes)} t`} />
          <DataRow label="Steam temperature" value={`${inputs.steamTempC} °C`} />
          <DataRow label="Injection rate" value={`${inputs.injectionRateTpd} t/d`} />
          <DataRow label="Soak duration" value={`${inputs.soakDays} d`} />
          <DataRow label="Pump speed" value={`${inputs.spm} SPM`} />
          <DataRow label="Stroke length" value={`${inputs.strokeLengthIn} in`} />
          <DataRow label="Pump depth" value={`${inputs.pumpDepthM} m`} />
          <DataRow label="Choke opening" value={`${inputs.chokePct}%`} />
        </Panel>

        <Panel title="Solved outputs" subtitle="Coupled reservoir + lift solution">
          <DataRow label="Cycle oil" value={`${fmtInt(out.cycleOilBbl)} bbl`} />
          <DataRow label="Cycle length" value={`${out.cycleDays} d`} />
          <DataRow label="Water cut" value={`${out.waterCutPct}%`} />
          <DataRow label="Rod loading" value={`${out.rodStressPct}%`} />
          <DataRow label="Energy delivered" value={`${fmtInt(out.energyGj)} GJ`} />
          <DataRow label="Energy per barrel" value={`${out.energyPerBbl} GJ/bbl`} />
          <DataRow label="Heat efficiency" value={`${out.heatEfficiencyPct}%`} />
          <DataRow label="Net value" value={`₹${out.netValueLakh} lakh`} />
          <div className="mt-3 space-y-2.5">
            <Meter label="Fillage" value={out.fillagePct} tone={out.fillagePct < 65 ? "crit" : "ok"} />
            <Meter label="Rod loading" value={out.rodStressPct} tone={out.rodStressPct > 82 ? "crit" : "warn"} />
            <Meter label="Heat efficiency" value={out.heatEfficiencyPct} tone="steam" />
          </div>
        </Panel>

        <Panel title="Twin advisories" subtitle="Generated with the current solution">
          <ul className="space-y-2">
            {out.warnings.map((warning) => (
              <li key={warning} className="flex gap-2 rounded-sm border border-warn/30 bg-warn/8 px-2.5 py-2 text-[11px] leading-relaxed text-warn">
                <span className="mt-1 size-1 shrink-0 rounded-full bg-warn" />
                {warning}
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <Disclaimer />
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Modelled cycle profile" subtitle="Rate and reservoir temperature through the cycle">
          <TrendChart
            data={out.profile}
            xKey="day"
            height={230}
            lines={[
              { key: "rate", name: "Oil rate (bopd)", color: CHART_COLORS.oil },
              { key: "temp", name: "Zone temperature (°C)", color: CHART_COLORS.steam },
            ]}
          />
        </Panel>
        <Panel title="Measured channels" subtitle="Wellhead temperature and fillage, 60 days">
          <TrendChart
            data={channels}
            xKey="day"
            height={230}
            lines={[
              { key: "temp", name: "Wellhead °C", color: CHART_COLORS.steam },
              { key: "fillage", name: "Fillage %", color: CHART_COLORS.ok },
            ]}
          />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <Panel title="Heat accounting" subtitle="Delivered to zone vs modelled losses">
          <BarsChart
            data={energySplit}
            xKey="stage"
            height={200}
            stacked
            bars={[
              { key: "heat", name: "To reservoir (GJ)", color: CHART_COLORS.oil },
              { key: "lost", name: "Losses (GJ)", color: CHART_COLORS.steam },
            ]}
          />
        </Panel>
        <Panel title="How to read this twin">
          <p className="text-xs leading-relaxed text-muted-foreground">
            The twin solves left to right. Steam tonnage, temperature and injection rate set an
            enthalpy budget; the heat-efficiency term decides how much reaches the zone. Soak duration
            converts that heat into mobility with diminishing returns. Mobility and cycle size set
            peak rate and the decline shape, which becomes the inflow the pump sees. Pump speed and
            stroke give a theoretical displacement; the ratio of inflow to displacement is fillage,
            and the pair sets rod loading. Failure risk and net value are then read off those.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            That ordering is why the demo well can look depleted and in fact be over-pumped: the
            reservoir term is healthy while the lift term is starved. Switch the set-point control
            above to <span className="text-foreground">Twin-optimised</span> to see the coupled effect
            of trimming steam and rebalancing the pump.
          </p>
          <div className="mt-3">
            <Disclaimer>
              This is an uncalibrated reduced-order surrogate on synthetic data, built to demonstrate
              the reasoning chain. It is not a reservoir simulator and carries no accuracy claim.
              Engineering validation and history matching are required before operational use.
            </Disclaimer>
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
