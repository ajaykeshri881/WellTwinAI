import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/welltwin/app-shell";
import { BarsChart, CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { Disclaimer, Kpi, Panel } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS, cycleHistory } from "@/lib/demo/wells";
import { fmtDate, fmtInt, fmtNum } from "@/lib/demo/formats";

export const Route = createFileRoute("/_app/css-history")({
  head: () => ({
    meta: [
      { title: "CSS Cycle History — WellTwin AI cycle-by-cycle performance" },
      {
        name: "description",
        content:
          "Completed synthetic steam cycles per well with steam injected, oil recovered, steam-oil ratio, peak rate, energy and outcome versus plan.",
      },
      { property: "og:title", content: "CSS Cycle History — WellTwin AI" },
      { property: "og:description", content: "How each synthetic well's steam cycles have actually performed over time." },
    ],
  }),
  component: CssHistoryPage,
});

function CssHistoryPage() {
  const [wellId, setWellId] = useState(HERO_WELL_ID);
  const [outcome, setOutcome] = useState<string>("all");

  const all = useMemo(() => cycleHistory(wellId), [wellId]);
  const cycles = all.filter((c) => outcome === "all" || c.outcome === outcome);
  const chart = [...all].reverse().map((c) => ({
    cycle: `#${c.cycle}`,
    steam: c.steamTonnes,
    oil: c.oilBbl,
    sor: c.sor,
    peak: c.peakRate,
  }));

  const totalSteam = all.reduce((s, c) => s + c.steamTonnes, 0);
  const totalOil = all.reduce((s, c) => s + c.oilBbl, 0);
  const avgSor = all.reduce((s, c) => s + c.sor, 0) / Math.max(all.length, 1);
  const bestCycle = [...all].sort((a, b) => a.sor - b.sor)[0];

  return (
    <AppShell
      title="CSS Cycle History"
      subtitle="Cycle-by-cycle synthetic performance. Use it to see whether each successive cycle is getting cheaper or more expensive per barrel."
      actions={
        <>
          <select
            value={wellId}
            onChange={(e) => setWellId(e.target.value)}
            className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
          >
            {WELLS.map((w) => (
              <option key={w.id} value={w.id}>
                {w.id}
              </option>
            ))}
          </select>
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
          >
            {["all", "Above plan", "On plan", "Below plan"].map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Completed cycles" value={all.length} />
        <Kpi label="Cumulative steam" value={fmtInt(totalSteam)} unit="t" tone="steam" />
        <Kpi label="Cumulative oil" value={fmtInt(totalOil)} unit="bbl" tone="oil" />
        <Kpi label="Average SOR" value={fmtNum(avgSor, 2)} tone={avgSor > 4.6 ? "warn" : "ok"} />
        <Kpi label="Best cycle" value={bestCycle ? `#${bestCycle.cycle}` : "—"} delta={bestCycle ? `SOR ${bestCycle.sor}` : ""} tone="ok" />
        <Kpi
          label="Below plan"
          value={all.filter((c) => c.outcome === "Below plan").length}
          unit="cycles"
          tone="crit"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title="Steam and oil by cycle" subtitle={`${wellId} — oldest cycle first`}>
          <BarsChart
            data={chart}
            xKey="cycle"
            height={230}
            bars={[
              { key: "steam", name: "Steam (t)", color: CHART_COLORS.steam },
              { key: "oil", name: "Oil (bbl)", color: CHART_COLORS.oil },
            ]}
          />
        </Panel>
        <Panel title="Efficiency trend" subtitle="Steam-oil ratio and peak rate across cycles">
          <TrendChart
            data={chart}
            xKey="cycle"
            height={230}
            refLine={{ y: 4.6, label: "SOR target" }}
            lines={[
              { key: "sor", name: "SOR", color: CHART_COLORS.warn },
              { key: "peak", name: "Peak rate (bopd)", color: CHART_COLORS.oil },
            ]}
          />
        </Panel>
      </div>

      <div className="mt-4">
        <Panel
          title="Cycle register"
          subtitle={`${cycles.length} of ${all.length} cycles shown · most recent first`}
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left">
              <thead>
                <tr className="border-b border-border">
                  {["Cycle", "Start", "Injection d", "Soak d", "Steam t", "Oil bbl", "SOR", "Peak bopd", "Energy GJ", "Outcome"].map((h) => (
                    <th key={h} className="px-4 py-2 label-caps">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cycles.map((c) => (
                  <tr key={c.cycle} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                    <td className="metric-num px-4 py-2.5 text-xs text-primary">#{c.cycle}</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{fmtDate(c.startDate)}</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{c.injectionDays}</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{c.soakDays}</td>
                    <td className="metric-num px-4 py-2.5 text-xs text-steam">{fmtInt(c.steamTonnes)}</td>
                    <td className="metric-num px-4 py-2.5 text-xs text-oil">{fmtInt(c.oilBbl)}</td>
                    <td className={"metric-num px-4 py-2.5 text-xs " + (c.sor > 4.6 ? "text-warn" : "text-ok")}>{c.sor}</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{c.peakRate}</td>
                    <td className="metric-num px-4 py-2.5 text-xs text-muted-foreground">{fmtInt(c.energyGj)}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{c.outcome}</td>
                  </tr>
                ))}
                {cycles.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center text-xs text-muted-foreground">
                      No cycles match this outcome filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Reading the register">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Successive cycles on a CSS well normally get less efficient: the heated zone grows, more
            heat leaks to formations that never produce, and water saturation rises. A register that
            shows steam climbing while oil holds flat is the clearest signal that the design, not the
            reservoir, needs to change. That is exactly the pattern the optimiser looks for when it
            proposes trimming tonnage rather than adding it.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/optimisation" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              See ranked opportunities
            </Link>
            <Link to="/simulator" search={{ well: wellId }} className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              Redesign next cycle
            </Link>
          </div>
        </Panel>
        <Panel title="Data provenance">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Every cycle record here is fabricated by the demo data engine from a fixed seed. Cycle
            counts, tonnages, recoveries and outcomes are internally consistent but correspond to no
            real well, field or operator.
          </p>
          <div className="mt-3">
            <Disclaimer />
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
