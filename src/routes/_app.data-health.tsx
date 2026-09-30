import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/welltwin/app-shell";
import { Disclaimer, Kpi, Meter, Panel } from "@/components/welltwin/primitives";
import { DATA_CHANNELS, MODELS } from "@/lib/demo/ops";
import { fmtDateTime, fmtNum } from "@/lib/demo/formats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/data-health")({
  head: () => ({
    meta: [
      { title: "Data & Model Health — WellTwin AI assurance view" },
      {
        name: "description",
        content:
          "Channel coverage and freshness for the emulated field data feed, plus model cards showing purpose, error, drift state and last fit date.",
      },
      { property: "og:title", content: "Data & Model Health — WellTwin AI assurance view" },
      { property: "og:description", content: "A twin is only as trustworthy as the feed behind it — this screen shows the feed." },
    ],
  }),
  component: DataHealthPage,
});

function DataHealthPage() {
  const avgCoverage = DATA_CHANNELS.reduce((s, c) => s + c.coveragePct, 0) / DATA_CHANNELS.length;
  const degraded = DATA_CHANNELS.filter((c) => c.status !== "healthy");
  const drifting = MODELS.filter((m) => m.drift !== "stable");

  function freshness(min: number) {
    if (min < 60) return `${min} min`;
    if (min < 1440) return `${fmtNum(min / 60, 1)} h`;
    return `${fmtNum(min / 1440, 1)} d`;
  }

  return (
    <AppShell
      title="Data & Model Health"
      subtitle="Assurance layer. If a channel is stale or a model is drifting, the twin's advice should be read with that in mind — so it is stated here plainly."
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Channels monitored" value={DATA_CHANNELS.length} />
        <Kpi label="Mean coverage" value={fmtNum(avgCoverage, 1)} unit="%" tone={avgCoverage > 85 ? "ok" : "warn"} />
        <Kpi label="Degraded / stale" value={degraded.length} tone="warn" />
        <Kpi label="Models in service" value={MODELS.length} />
        <Kpi label="Models drifting" value={drifting.length} tone={drifting.length ? "warn" : "ok"} />
        <Kpi label="Feed" value="Emulated" delta="no live SCADA" tone="steam" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Channel health" subtitle="Coverage is the share of expected samples received; freshness is the age of the newest sample" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-border">
                  {["Tag", "Description", "Coverage", "Freshness", "Status", "Source"].map((h) => (
                    <th key={h} className="px-4 py-2 label-caps">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DATA_CHANNELS.map((c) => (
                  <tr key={c.tag} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                    <td className="metric-num px-4 py-2.5 text-xs text-primary">{c.tag}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{c.description}</td>
                    <td className="w-36 px-4 py-2.5">
                      <Meter value={c.coveragePct} tone={c.coveragePct > 85 ? "ok" : c.coveragePct > 60 ? "warn" : "crit"} />
                      <span className="metric-num text-[10px] text-muted-foreground">{c.coveragePct}%</span>
                    </td>
                    <td className="metric-num px-4 py-2.5 text-xs">{freshness(c.freshnessMin)}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          "rounded-sm border px-1.5 font-mono text-[10px] uppercase",
                          c.status === "healthy"
                            ? "border-ok/40 bg-ok/10 text-ok"
                            : c.status === "degraded"
                              ? "border-warn/40 bg-warn/10 text-warn"
                              : "border-crit/40 bg-crit/10 text-crit",
                        )}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{c.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="How degraded data is handled">
          <p className="text-xs leading-relaxed text-muted-foreground">
            When a channel goes stale the twin does not silently carry the last value forward. It falls
            back to a modelled estimate, lowers the confidence attached to any advice that depends on
            that channel, and raises a data alert naming the tag. Annular fluid level and steam quality
            are the two weakest feeds in this demo because in real heavy-oil operations both are usually
            measured periodically rather than continuously.
          </p>
          <ul className="mt-3 space-y-1.5">
            {[
              "Stale tag → modelled fallback, confidence reduced",
              "Coverage below 70% → channel excluded from re-fit",
              "Step change without a matching event → flagged, not smoothed",
              "Every fallback is visible in the well file, not hidden",
            ].map((t) => (
              <li key={t} className="flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary" />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <Link to="/alerts" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              See data alerts
            </Link>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {MODELS.map((m) => (
          <Panel
            key={m.name}
            title={m.name}
            subtitle={m.purpose}
            right={
              <span
                className={cn(
                  "rounded-sm border px-1.5 font-mono text-[10px] uppercase",
                  m.drift === "stable" ? "border-ok/40 bg-ok/10 text-ok" : m.drift === "watch" ? "border-warn/40 bg-warn/10 text-warn" : "border-crit/40 bg-crit/10 text-crit",
                )}
              >
                {m.drift}
              </span>
            }
          >
            {[
              ["Approach", m.kind],
              ["Reported error", m.mae],
              ["Features", String(m.features)],
              ["Last fit", fmtDateTime(m.lastFit)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-3 border-b border-border/60 py-2 last:border-0">
                <span className="text-[11px] text-muted-foreground">{k}</span>
                <span className="metric-num max-w-[60%] text-right text-[11px]">{v}</span>
              </div>
            ))}
          </Panel>
        ))}
      </div>

      <div className="mt-4">
        <Disclaimer>
          Error metrics quoted on these model cards come from back-tests against the same synthetic data
          engine that generated the history. They demonstrate the assurance workflow and say nothing
          about accuracy on real wells. Field calibration and independent engineering validation are
          required before any of this is used operationally.
        </Disclaimer>
      </div>
    </AppShell>
  );
}
