import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AppShell } from "@/components/welltwin/app-shell";
import { Disclaimer, Meter, Panel, SeverityPill } from "@/components/welltwin/primitives";
import { RECOMMENDATIONS, type RecState } from "@/lib/demo/ops";
import { useWorkflow } from "@/lib/demo/store";
import { fmtDateTime } from "@/lib/demo/formats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/recommendations")({
  head: () => ({
    meta: [
      { title: "Operator Recommendation — WellTwin AI decision workflow" },
      {
        name: "description",
        content:
          "Review twin recommendations with rationale, expected outcome, confidence and guardrails, then accept, defer or reject with an audit trail. Synthetic demonstration.",
      },
      { property: "og:title", content: "Operator Recommendation — WellTwin AI" },
      {
        property: "og:description",
        content: "The human-in-the-loop step: no set-point changes without an operator decision and a recorded reason.",
      },
    ],
  }),
  component: RecommendationsPage,
});

const STATE_TONE: Record<RecState, string> = {
  pending: "border-warn/40 bg-warn/10 text-warn",
  accepted: "border-ok/40 bg-ok/10 text-ok",
  rejected: "border-crit/40 bg-crit/10 text-crit",
  deferred: "border-info/40 bg-info/10 text-info",
};

function RecommendationsPage() {
  const { state, setRecState } = useWorkflow();
  const [selectedId, setSelectedId] = useState(RECOMMENDATIONS[0]!.id);
  const [note, setNote] = useState("");
  const rec = RECOMMENDATIONS.find((r) => r.id === selectedId)!;
  const current = state.recs[rec.id] ?? "pending";

  function decide(next: RecState) {
    setRecState(rec.id, next, note.trim() || undefined);
    setNote("");
    const msg: Record<RecState, string> = {
      accepted: "Recommendation accepted",
      rejected: "Recommendation rejected",
      deferred: "Recommendation deferred",
      pending: "Recommendation reopened",
    };
    toast.success(`${msg[next]} · ${rec.id}`, {
      description:
        next === "accepted"
          ? "Logged as an advisory action. Nothing was written to field equipment in this demo."
          : "Decision and reason recorded in the audit trail.",
    });
  }

  return (
    <AppShell
      title="Operator Recommendation"
      subtitle="The twin proposes; the operator decides. Every decision is recorded with its reason."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/simulator" search={{ well: rec.wellId }}>
            Test in simulator
          </Link>
        </Button>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <Panel title="Queue" subtitle={`${RECOMMENDATIONS.length} synthetic recommendations`} bodyClassName="p-0">
          <div className="divide-y divide-border">
            {RECOMMENDATIONS.map((r) => {
              const s = state.recs[r.id] ?? "pending";
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={cn(
                    "block w-full px-4 py-3 text-left transition-colors hover:bg-secondary/60",
                    selectedId === r.id && "border-l-2 border-primary bg-secondary/70",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <SeverityPill severity={r.priority} />
                    <span className="metric-num text-[11px] text-primary">{r.wellId}</span>
                    <span
                      className={cn(
                        "ml-auto rounded-sm border px-1.5 font-mono text-[10px] uppercase",
                        STATE_TONE[s],
                      )}
                    >
                      {s}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs leading-snug">{r.headline}</div>
                  <div className="metric-num mt-1 text-[10px] text-muted-foreground">
                    {r.id} · {r.confidencePct}% confidence
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel
            title={`${rec.id} · ${rec.wellId}`}
            subtitle={rec.headline}
            right={
              <span className={cn("rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase", STATE_TONE[current])}>
                {current}
              </span>
            }
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <div className="label-caps">Why the twin says this</div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{rec.rationale}</p>
                <div className="mt-4">
                  <Meter label={`Model confidence (${rec.confidencePct}%)`} value={rec.confidencePct} tone={rec.confidencePct > 70 ? "ok" : "warn"} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/explainability">Feature contributions</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/wells/$wellId" params={{ wellId: rec.wellId }}>
                      Open well file
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="label-caps">Proposed set-point change</div>
                  <div className="mt-2 space-y-1.5">
                    {rec.actions.map((a) => (
                      <div key={a.param} className="flex items-center justify-between rounded-sm border border-border bg-card px-3 py-2">
                        <span className="text-xs text-muted-foreground">{a.param}</span>
                        <span className="metric-num text-xs">
                          <span className="text-muted-foreground">{a.from}</span>
                          <span className="mx-1.5 text-primary">→</span>
                          <span className="text-ok">{a.to}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="label-caps">Modelled outcome</div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {rec.expected.map((e) => (
                      <div key={e.label} className="rounded-sm border border-border bg-card px-2.5 py-2">
                        <div className="text-[10px] text-muted-foreground">{e.label}</div>
                        <div className="metric-num text-xs text-ok">{e.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-md border border-warn/35 bg-warn/8 p-3">
              <div className="label-caps text-warn">Guardrails — must hold before execution</div>
              <ul className="mt-2 space-y-1.5">
                {rec.guardrails.map((g) => (
                  <li key={g} className="flex gap-2 text-[11px] leading-relaxed text-warn">
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-warn" />
                    {g}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5">
              <div className="label-caps">Operator note (recorded with the decision)</div>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="e.g. Agreed with lift engineer; will execute after the dynamometer survey on WO-5509."
                className="mt-2 bg-secondary text-xs"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => decide("accepted")} disabled={current === "accepted"}>
                  Accept
                </Button>
                <Button size="sm" variant="outline" onClick={() => decide("deferred")} disabled={current === "deferred"}>
                  Defer
                </Button>
                <Button size="sm" variant="destructive" onClick={() => decide("rejected")} disabled={current === "rejected"}>
                  Reject
                </Button>
                {current !== "pending" && (
                  <Button size="sm" variant="ghost" onClick={() => decide("pending")}>
                    Reopen
                  </Button>
                )}
              </div>
              {state.recNotes[rec.id] && (
                <p className="mt-3 rounded-sm border border-border bg-card px-3 py-2 text-[11px] text-muted-foreground">
                  Last recorded note: {state.recNotes[rec.id]}
                </p>
              )}
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Decision audit trail" subtitle="This browser session" bodyClassName="p-0">
              {state.log.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground">
                  No decisions recorded yet. Accept, defer or reject a recommendation to create an entry.
                </p>
              ) : (
                <div className="max-h-64 divide-y divide-border overflow-y-auto">
                  {state.log.map((l, i) => (
                    <div key={i} className="px-4 py-2">
                      <div className="text-xs">{l.text}</div>
                      <div className="metric-num text-[10px] text-muted-foreground">{fmtDateTime(l.at)}</div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
            <Panel title="Why a human step exists at all">
              <p className="text-xs leading-relaxed text-muted-foreground">
                A surrogate model does not know about a cracked flowline, a crew on another pad, or a
                rod string that was already fished twice. Accepting a recommendation here records an
                advisory decision only; in a real deployment the same action would open a management-of-change
                item with engineering sign-off, and no set-point would move until that closed.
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
