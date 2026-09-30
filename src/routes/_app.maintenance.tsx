import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/welltwin/app-shell";
import { Disclaimer, Kpi, Panel, SeverityPill } from "@/components/welltwin/primitives";
import { MAINTENANCE } from "@/lib/demo/ops";
import { useWorkflow } from "@/lib/demo/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/maintenance")({
  head: () => ({
    meta: [
      { title: "Maintenance — WellTwin AI predictive work orders" },
      {
        name: "description",
        content:
          "Predictive, preventive and corrective work orders for the synthetic field, with crew, duration, deferral risk and a simple status board.",
      },
      { property: "og:title", content: "Maintenance — WellTwin AI predictive work orders" },
      { property: "og:description", content: "Turn predicted failures into scheduled work before they become downtime." },
    ],
  }),
  component: MaintenancePage,
});

const COLUMNS = ["Planned", "Scheduled", "In progress", "Complete"] as const;

function MaintenancePage() {
  const { state, setJobStatus } = useWorkflow();
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const jobs = MAINTENANCE.filter((m) => typeFilter === "all" || m.type === typeFilter);
  const statusOf = (id: string) => state.jobs[id] ?? MAINTENANCE.find((m) => m.id === id)!.status;

  const totalHours = jobs.reduce((s, m) => s + m.hours, 0);
  const overdue = jobs.filter((m) => m.dueDays <= 1 && statusOf(m.id) !== "Complete").length;

  function advance(id: string) {
    const current = statusOf(id);
    const idx = COLUMNS.indexOf(current as (typeof COLUMNS)[number]);
    const next = COLUMNS[Math.min(idx + 1, COLUMNS.length - 1)]!;
    setJobStatus(id, next);
    toast.success(`${id} moved to ${next}`);
  }

  return (
    <AppShell
      title="Maintenance"
      subtitle="Work generated from twin predictions and alerts. Moving a card records a demo action only — no real crew is dispatched."
      actions={
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
        >
          {["all", "Predictive", "Preventive", "Corrective"].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Open work orders" value={jobs.filter((m) => statusOf(m.id) !== "Complete").length} />
        <Kpi label="Due within 24 h" value={overdue} tone="crit" />
        <Kpi label="Predictive share" value={`${Math.round((MAINTENANCE.filter((m) => m.type === "Predictive").length / MAINTENANCE.length) * 100)}%`} tone="ok" />
        <Kpi label="Planned hours" value={totalHours} unit="h" />
        <Kpi label="Crews engaged" value={new Set(jobs.map((m) => m.crew)).size} />
        <Kpi label="Complete" value={jobs.filter((m) => statusOf(m.id) === "Complete").length} tone="ok" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = jobs.filter((m) => statusOf(m.id) === col);
          return (
            <Panel key={col} title={col} subtitle={`${items.length} work orders`} bodyClassName="p-3">
              <div className="space-y-2">
                {items.length === 0 && <p className="px-1 text-xs text-muted-foreground">Nothing here.</p>}
                {items.map((m) => (
                  <div key={m.id} className="rounded-sm border border-border bg-card p-3">
                    <div className="flex items-center gap-2">
                      <span className="metric-num text-[11px] text-primary">{m.id}</span>
                      <Link
                        to="/wells/$wellId"
                        params={{ wellId: m.wellId }}
                        className="metric-num text-[11px] text-steam hover:underline"
                      >
                        {m.wellId}
                      </Link>
                      <SeverityPill severity={m.riskIfDeferred} />
                    </div>
                    <div className="mt-1.5 text-xs leading-snug">{m.task}</div>
                    <div className="metric-num mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                      <span>{m.type}</span>
                      <span>{m.crew}</span>
                      <span>{m.hours} h</span>
                      <span className={cn(m.dueDays <= 1 ? "text-crit" : "")}>due {m.dueDays} d</span>
                    </div>
                    {col !== "Complete" && (
                      <Button size="sm" variant="outline" className="mt-2 h-7 w-full text-[11px]" onClick={() => advance(m.id)}>
                        Advance status →
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Panel>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Work order register" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b border-border">
                  {["ID", "Well", "Task", "Type", "Crew", "Hours", "Due", "Risk if deferred", "Status"].map((h) => (
                    <th key={h} className="px-4 py-2 label-caps">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {jobs.map((m) => (
                  <tr key={m.id} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                    <td className="metric-num px-4 py-2.5 text-xs text-primary">{m.id}</td>
                    <td className="px-4 py-2.5">
                      <Link to="/wells/$wellId" params={{ wellId: m.wellId }} className="metric-num text-xs text-steam hover:underline">
                        {m.wellId}
                      </Link>
                    </td>
                    <td className="max-w-[280px] px-4 py-2.5 text-xs">{m.task}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{m.type}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{m.crew}</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{m.hours}</td>
                    <td className={"metric-num px-4 py-2.5 text-xs " + (m.dueDays <= 1 ? "text-crit" : "")}>{m.dueDays} d</td>
                    <td className="px-4 py-2.5">
                      <SeverityPill severity={m.riskIfDeferred} />
                    </td>
                    <td className="px-4 py-2.5 text-xs">{statusOf(m.id)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Why predictive work matters here">
          <p className="text-xs leading-relaxed text-muted-foreground">
            A rod-string failure on a heavy-oil well is rarely just the cost of the rods. The well is
            down for days, the heated zone keeps cooling while it waits, and the next cycle inherits a
            worse starting point. Catching the fillage and rod-loading signature early converts an
            unplanned workover into a four-hour scheduled intervention.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Work orders in this demo originate from the failure-risk model on the Predictions screen and
            from acknowledged alerts, which is why each card names the well it came from.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/predictions" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              Failure predictions
            </Link>
            <Link to="/alerts" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
              Alert triage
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
