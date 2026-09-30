import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/welltwin/app-shell";
import { BarsChart, CHART_COLORS, TrendChart } from "@/components/welltwin/charts";
import { Disclaimer, Kpi, Meter, Panel, StatusPill } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS, series } from "@/lib/demo/wells";
import { fmtDate, fmtInt } from "@/lib/demo/formats";

export const Route = createFileRoute("/_app/css-operations")({
  head: () => ({
    meta: [
      { title: "CSS Operations — WellTwin AI steam cycle board" },
      {
        name: "description",
        content:
          "Phase board for cyclic steam stimulation across the synthetic field: injection, soak and production wells with steam accounting and cycle progress.",
      },
      { property: "og:title", content: "CSS Operations — WellTwin AI steam cycle board" },
      { property: "og:description", content: "Where every synthetic well sits in its steam cycle, and what steam it has consumed." },
    ],
  }),
  component: CssOperationsPage,
});

const PHASES = [
  { key: "steaming", title: "Steam injection", note: "Heat being delivered to the near-wellbore zone" },
  { key: "soaking", title: "Soak", note: "Well shut in while viscosity falls" },
  { key: "producing", title: "Production", note: "On pump, declining from cycle peak" },
  { key: "down", title: "Off cycle", note: "Down or under workover — no cycle in progress" },
] as const;

function CssOperationsPage() {
  const steamTrace = series(HERO_WELL_ID, "steam", 60);
  const sorTrace = series(HERO_WELL_ID, "sor", 60);
  const trace = steamTrace.map((d, i) => ({ day: d.day, steam: d.value, sor: sorTrace[i]!.value }));
  const steamByWell = WELLS.map((w) => ({ id: w.id, steam: Math.round(w.steamInjectedTonnes), sor: w.sor }));

  const totalSteam = WELLS.reduce((s, w) => s + w.steamInjectedTonnes, 0);
  const injecting = WELLS.filter((w) => w.status === "steaming");
  const soaking = WELLS.filter((w) => w.status === "soaking");
  const producing = WELLS.filter((w) => w.status === "producing");

  return (
    <AppShell
      title="CSS Operations"
      subtitle="Cyclic steam stimulation phase board. Cycle positions, steam accounting and efficiency for the synthetic field."
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Injecting" value={injecting.length} unit="wells" tone="steam" />
        <Kpi label="Soaking" value={soaking.length} unit="wells" />
        <Kpi label="Producing" value={producing.length} unit="wells" tone="ok" />
        <Kpi label="Steam in current cycles" value={fmtInt(totalSteam)} unit="t" tone="steam" />
        <Kpi label="Field SOR" value={(WELLS.reduce((s, w) => s + w.sor, 0) / WELLS.length).toFixed(2)} delta="target ≤ 4.6" />
        <Kpi
          label="Cycles due ≤ 14 d"
          value={WELLS.filter((w) => w.nextCssDueDays <= 14).length}
          tone="warn"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-4">
        {PHASES.map((p) => {
          const wells = WELLS.filter((w) =>
            p.key === "down" ? w.status === "down" || w.status === "workover" : w.status === p.key,
          );
          return (
            <Panel key={p.key} title={p.title} subtitle={p.note} bodyClassName="p-0">
              {wells.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground">No wells in this phase.</p>
              ) : (
                <div className="divide-y divide-border">
                  {wells.map((w) => (
                    <Link
                      key={w.id}
                      to="/wells/$wellId"
                      params={{ wellId: w.id }}
                      className="block px-4 py-3 hover:bg-secondary/60"
                    >
                      <div className="flex items-center justify-between">
                        <span className="metric-num text-xs text-primary">{w.id}</span>
                        <StatusPill status={w.status} />
                      </div>
                      <div className="metric-num mt-1.5 text-[11px] text-muted-foreground">
                        day {w.cycleDay} of {w.cycleLengthDays} · cycle #{w.cycleNumber}
                      </div>
                      <div className="mt-2">
                        <Meter
                          value={(w.cycleDay / w.cycleLengthDays) * 100}
                          tone={p.key === "steaming" ? "steam" : p.key === "down" ? "crit" : "ok"}
                        />
                      </div>
                      <div className="metric-num mt-2 flex justify-between text-[10px] text-muted-foreground">
                        <span>{fmtInt(w.steamInjectedTonnes)} t steam</span>
                        <span>SOR {w.sor}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Panel>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Panel title={`${HERO_WELL_ID} · steam rate and SOR`} subtitle="60-day synthetic trace">
          <TrendChart
            data={trace}
            xKey="day"
            height={230}
            refLine={{ y: 4.6, label: "SOR target" }}
            lines={[
              { key: "steam", name: "Steam (t/d)", color: CHART_COLORS.steam },
              { key: "sor", name: "SOR", color: CHART_COLORS.warn },
            ]}
          />
        </Panel>
        <Panel title="Steam consumed vs efficiency" subtitle="Current cycle, by well">
          <BarsChart
            data={steamByWell}
            xKey="id"
            height={230}
            bars={[
              { key: "steam", name: "Steam (t)", color: CHART_COLORS.steam },
              { key: "sor", name: "SOR", color: CHART_COLORS.warn },
            ]}
          />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Upcoming cycle schedule" subtitle="Ordered by days until the next CSS cycle is due" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-border">
                  {["Well", "Last steam", "Due in", "Cycle #", "Steam last cycle", "SOR", "Status"].map((h) => (
                    <th key={h} className="px-4 py-2 label-caps">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...WELLS]
                  .sort((a, b) => a.nextCssDueDays - b.nextCssDueDays)
                  .map((w) => (
                    <tr key={w.id} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                      <td className="px-4 py-2.5">
                        <Link to="/wells/$wellId" params={{ wellId: w.id }} className="metric-num text-xs text-primary hover:underline">
                          {w.id}
                        </Link>
                      </td>
                      <td className="metric-num px-4 py-2.5 text-xs">{fmtDate(w.lastSteamDate)}</td>
                      <td className={"metric-num px-4 py-2.5 text-xs " + (w.nextCssDueDays <= 14 ? "text-warn" : "")}>
                        {w.nextCssDueDays} d
                      </td>
                      <td className="metric-num px-4 py-2.5 text-xs">#{w.cycleNumber}</td>
                      <td className="metric-num px-4 py-2.5 text-xs text-steam">{fmtInt(w.steamInjectedTonnes)} t</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{w.sor}</td>
                      <td className="px-4 py-2.5">
                        <StatusPill status={w.status} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Operating notes">
          <p className="text-xs leading-relaxed text-muted-foreground">
            The board is ordered the way a morning meeting runs: what is taking steam now, what is shut
            in, what is on pump, and what cannot take a cycle at all. Steam-oil ratio is shown beside
            every tonnage because tonnage alone rewards the wrong behaviour — a well can look busy and
            still be the worst place in the field to put the next tonne of steam.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Wells whose SOR has drifted above the target band appear as steam-trim candidates in the
            Optimisation Centre, and the recommendation queue carries the specific design change.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/optimisation" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              Optimisation centre
            </Link>
            <Link to="/css-history" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              Cycle history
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
