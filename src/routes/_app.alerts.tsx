import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppShell } from "@/components/welltwin/app-shell";
import { RiskScatter } from "@/components/welltwin/charts";
import { Disclaimer, Kpi, Panel, SeverityPill } from "@/components/welltwin/primitives";
import { ALERTS, riskMatrix, type AlertState, type Severity } from "@/lib/demo/ops";
import { useWorkflow } from "@/lib/demo/store";
import { fmtDateTime } from "@/lib/demo/formats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/alerts")({
  head: () => ({
    meta: [
      { title: "Alerts & Risk — WellTwin AI triage board" },
      {
        name: "description",
        content:
          "Severity-ordered synthetic alert triage with acknowledgement and closure, plus a likelihood versus production-impact risk matrix across the field.",
      },
      { property: "og:title", content: "Alerts & Risk — WellTwin AI triage board" },
      { property: "og:description", content: "Triage synthetic alerts and see field risk in one likelihood/impact view." },
    ],
  }),
  component: AlertsPage,
});

const SEV_ORDER: Severity[] = ["critical", "high", "medium", "low"];

function AlertsPage() {
  const { state, setAlertState } = useWorkflow();
  const [q, setQ] = useState("");
  const [sev, setSev] = useState<Severity | "all">("all");
  const [status, setStatus] = useState<AlertState | "all">("all");
  const [cat, setCat] = useState<string>("all");
  const [selected, setSelected] = useState(ALERTS[0]!.id);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return ALERTS.filter(
      (a) =>
        (!term || a.title.toLowerCase().includes(term) || a.wellId.toLowerCase().includes(term) || a.id.toLowerCase().includes(term)) &&
        (sev === "all" || a.severity === sev) &&
        (status === "all" || (state.alerts[a.id] ?? a.state) === status) &&
        (cat === "all" || a.category === cat),
    ).sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity));
  }, [q, sev, status, cat, state.alerts]);

  const alert = ALERTS.find((a) => a.id === selected) ?? rows[0] ?? ALERTS[0]!;
  const alertState = state.alerts[alert.id] ?? alert.state;
  const counts = SEV_ORDER.map((s) => ({
    s,
    n: ALERTS.filter((a) => a.severity === s && (state.alerts[a.id] ?? a.state) === "open").length,
  }));

  return (
    <AppShell
      title="Alerts & Risk"
      subtitle="Synthetic alert triage. Acknowledging or closing an alert here records a demo action only."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            rows.forEach((a) => {
              if ((state.alerts[a.id] ?? a.state) === "open") setAlertState(a.id, "ack");
            });
            toast.success("Filtered open alerts acknowledged");
          }}
        >
          Acknowledge filtered
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {counts.map((c) => (
          <Kpi
            key={c.s}
            label={`${c.s} open`}
            value={c.n}
            tone={c.s === "critical" || c.s === "high" ? "crit" : c.s === "medium" ? "warn" : "default"}
          />
        ))}
        <Kpi label="Acknowledged" value={Object.values(state.alerts).filter((s) => s === "ack").length} tone="steam" />
        <Kpi label="Closed" value={Object.values(state.alerts).filter((s) => s === "closed").length} tone="ok" />
      </div>

      <div className="mt-4">
        <Panel>
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <span className="label-caps">Search</span>
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Alert, well or text…"
                className="mt-1 h-8 bg-secondary font-mono text-xs"
              />
            </div>
            {[
              { label: "Severity", value: sev, set: (v: string) => setSev(v as Severity | "all"), options: ["all", ...SEV_ORDER] },
              { label: "State", value: status, set: (v: string) => setStatus(v as AlertState | "all"), options: ["all", "open", "ack", "closed"] },
              { label: "Category", value: cat, set: setCat, options: ["all", "SRP", "CSS", "Integrity", "Data", "Model"] },
            ].map((f) => (
              <label key={f.label} className="block">
                <span className="label-caps">{f.label}</span>
                <select
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  className="mt-1 block h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
                >
                  {f.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQ("");
                setSev("all");
                setStatus("all");
                setCat("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Panel title="Triage queue" subtitle={`${rows.length} of ${ALERTS.length} alerts`} bodyClassName="p-0">
          <div className="max-h-[520px] divide-y divide-border overflow-y-auto">
            {rows.map((a) => {
              const s = state.alerts[a.id] ?? a.state;
              return (
                <button
                  key={a.id}
                  onClick={() => setSelected(a.id)}
                  className={cn(
                    "block w-full px-4 py-3 text-left hover:bg-secondary/60",
                    selected === a.id && "border-l-2 border-primary bg-secondary/70",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityPill severity={a.severity} />
                    <span className="metric-num text-[11px] text-primary">{a.wellId}</span>
                    <span className="metric-num text-[11px] text-muted-foreground">{a.id}</span>
                    <span className="rounded-sm border border-border px-1.5 font-mono text-[10px] uppercase text-muted-foreground">
                      {a.category}
                    </span>
                    <span
                      className={cn(
                        "ml-auto rounded-sm border px-1.5 font-mono text-[10px] uppercase",
                        s === "open" ? "border-crit/40 bg-crit/10 text-crit" : s === "ack" ? "border-warn/40 bg-warn/10 text-warn" : "border-ok/40 bg-ok/10 text-ok",
                      )}
                    >
                      {s}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs">{a.title}</div>
                  <div className="metric-num mt-0.5 text-[10px] text-muted-foreground">{fmtDateTime(a.raisedAt)}</div>
                </button>
              );
            })}
            {rows.length === 0 && <p className="p-6 text-center text-xs text-muted-foreground">No alerts match these filters.</p>}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel
            title={`${alert.id} · ${alert.wellId}`}
            subtitle={alert.title}
            right={<SeverityPill severity={alert.severity} />}
          >
            <p className="text-xs leading-relaxed text-muted-foreground">{alert.detail}</p>

            <div className="mt-4 rounded-md border border-border bg-card p-3">
              <div className="label-caps">Twin recommendation</div>
              <p className="mt-1.5 text-xs">{alert.recommendation}</p>
              <div className="metric-num mt-2 text-[11px] text-steam">{alert.confidencePct}% model confidence</div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { setAlertState(alert.id, "ack"); toast.success(`${alert.id} acknowledged`); }} disabled={alertState === "ack"}>
                Acknowledge
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => { setAlertState(alert.id, "closed"); toast.success(`${alert.id} closed`); }}
                disabled={alertState === "closed"}
              >
                Close
              </Button>
              {alertState !== "open" && (
                <Button size="sm" variant="ghost" onClick={() => setAlertState(alert.id, "open")}>
                  Reopen
                </Button>
              )}
              <Button asChild size="sm" variant="outline">
                <Link to="/wells/$wellId" params={{ wellId: alert.wellId }}>
                  Open well
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/simulator" search={{ well: alert.wellId }}>
                  Simulate the fix
                </Link>
              </Button>
            </div>
          </Panel>

          <Panel title="Field risk matrix" subtitle="Failure likelihood against production impact — click-free synthetic view">
            <RiskScatter data={riskMatrix()} height={280} />
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Wells in the upper-right quadrant carry both a high failure likelihood and a large
              production consequence, so they are the ones worth a crew today rather than next week.
            </p>
          </Panel>

          <Disclaimer />
        </div>
      </div>
    </AppShell>
  );
}
