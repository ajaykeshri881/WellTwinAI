import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { AppShell } from "@/components/welltwin/app-shell";
import { BarsChart, CHART_COLORS } from "@/components/welltwin/charts";
import { Disclaimer, Kpi, Panel, RiskPill } from "@/components/welltwin/primitives";
import { WELLS } from "@/lib/demo/wells";
import { defaultInputs, optimisedInputs, simulate } from "@/lib/demo/twin";
import { fmtInt, fmtNum, signed } from "@/lib/demo/formats";

export const Route = createFileRoute("/_app/optimisation")({
  head: () => ({
    meta: [
      { title: "Optimisation Centre — WellTwin AI field-wide steam allocation" },
      {
        name: "description",
        content:
          "Rank synthetic wells by modelled uplift per tonne of steam, apply a field steam constraint, and see which wells the optimiser would fund this month.",
      },
      { property: "og:title", content: "Optimisation Centre — WellTwin AI" },
      {
        property: "og:description",
        content: "Constrained allocation of a limited steam budget across twelve synthetic heavy-oil wells.",
      },
    ],
  }),
  component: OptimisationPage,
});

function OptimisationPage() {
  const [budget, setBudget] = useState(9000);
  const [objective, setObjective] = useState<"value" | "oil" | "sor">("value");

  const candidates = useMemo(() => {
    return WELLS.map((w) => {
      const base = simulate(w.id, defaultInputs(w.id));
      const opt = simulate(w.id, optimisedInputs(w.id));
      const steam = optimisedInputs(w.id).steamTonnes;
      const dValue = Math.round((opt.netValueLakh - base.netValueLakh) * 10) / 10;
      const dOil = Math.round((opt.avgOilRate - base.avgOilRate) * 10) / 10;
      const dSor = Math.round((base.sor - opt.sor) * 100) / 100;
      return {
        id: w.id,
        risk: w.risk,
        status: w.status,
        steam,
        base,
        opt,
        dValue,
        dOil,
        dSor,
        efficiency: Math.round((dValue / (steam / 1000)) * 10) / 10,
      };
    }).sort((a, b) =>
      objective === "value" ? b.efficiency - a.efficiency : objective === "oil" ? b.dOil - a.dOil : b.dSor - a.dSor,
    );
  }, [objective]);

  const { funded, usedSteam } = useMemo(() => {
    let used = 0;
    const list: string[] = [];
    for (const c of candidates) {
      if (c.status === "down" || c.status === "workover") continue;
      if (used + c.steam <= budget) {
        used += c.steam;
        list.push(c.id);
      }
    }
    return { funded: new Set(list), usedSteam: used };
  }, [candidates, budget]);

  const fundedList = candidates.filter((c) => funded.has(c.id));
  const totalValue = Math.round(fundedList.reduce((s, c) => s + c.dValue, 0) * 10) / 10;
  const totalOil = Math.round(fundedList.reduce((s, c) => s + c.dOil, 0) * 10) / 10;
  const chart = candidates.map((c) => ({ id: c.id, uplift: c.dValue, steam: Math.round(c.steam / 100) }));

  return (
    <AppShell
      title="Optimisation Centre"
      subtitle="Which wells should get steam next, given a fixed field budget. All quantities are synthetic and modelled."
      actions={
        <Button
          size="sm"
          onClick={() =>
            toast.success(`${fundedList.length} wells staged for review`, {
              description: "Staged plans are advisory only in this demo and create no field instruction.",
            })
          }
        >
          Stage funded plan
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Steam budget" value={fmtInt(budget)} unit="t" />
        <Kpi label="Allocated" value={fmtInt(usedSteam)} unit="t" delta={`${Math.round((usedSteam / budget) * 100)}% of budget`} tone="steam" />
        <Kpi label="Wells funded" value={`${fundedList.length}/${WELLS.length}`} tone="ok" />
        <Kpi label="Modelled value gain" value={`₹${fmtNum(totalValue, 1)}`} unit="lakh" tone="ok" />
        <Kpi label="Modelled oil gain" value={signed(totalOil)} unit="bopd" tone="oil" />
        <Kpi label="Objective" value={objective === "value" ? "₹/t steam" : objective === "oil" ? "Oil rate" : "SOR"} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[320px_1fr]">
        <Panel title="Constraints and objective">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs">Field steam budget</span>
              <span className="metric-num text-xs text-primary">{fmtInt(budget)} t</span>
            </div>
            <Slider
              className="mt-2"
              value={[budget]}
              min={2000}
              max={22000}
              step={250}
              onValueChange={(v) => setBudget(v[0]!)}
            />
            <p className="mt-1 text-[10px] text-muted-foreground">
              Wells are funded greedily in ranked order until the budget is exhausted.
            </p>
          </div>

          <div className="mt-5">
            <span className="label-caps">Ranking objective</span>
            <div className="mt-2 space-y-1.5">
              {[
                { k: "value" as const, l: "Value per tonne of steam", d: "Maximise ₹ uplift per tonne injected" },
                { k: "oil" as const, l: "Oil rate uplift", d: "Maximise modelled bopd gain" },
                { k: "sor" as const, l: "Steam efficiency", d: "Maximise SOR improvement" },
              ].map((o) => (
                <button
                  key={o.k}
                  onClick={() => setObjective(o.k)}
                  className={
                    "block w-full rounded-sm border px-2.5 py-2 text-left transition-colors " +
                    (objective === o.k
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/40")
                  }
                >
                  <div className="text-xs text-foreground">{o.l}</div>
                  <div className="text-[10px] text-muted-foreground">{o.d}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-sm border border-border bg-card px-3 py-2.5">
            <div className="label-caps">Exclusions applied</div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Wells that are down or under workover are excluded from allocation regardless of their
              modelled uplift, because a steam cycle cannot be executed on them.
            </p>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Modelled uplift by well" subtitle="Value gain (₹ lakh) and steam request (t ÷ 100)">
            <BarsChart
              data={chart}
              xKey="id"
              height={220}
              bars={[
                { key: "uplift", name: "Value gain (₹ lakh)", color: CHART_COLORS.ok },
                { key: "steam", name: "Steam request (t/100)", color: CHART_COLORS.steam },
              ]}
            />
          </Panel>

          <Panel title="Ranked opportunity list" subtitle="Funded rows are highlighted" bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    {["Rank", "Well", "Steam t", "Δ oil bopd", "Δ SOR", "Δ value ₹L", "₹L / kt", "Risk", "Status", ""].map((h) => (
                      <th key={h} className="px-4 py-2 label-caps">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((c, i) => {
                    const isFunded = funded.has(c.id);
                    const blocked = c.status === "down" || c.status === "workover";
                    return (
                      <tr
                        key={c.id}
                        className={
                          "border-b border-border/60 last:border-0 " +
                          (isFunded ? "bg-ok/6" : blocked ? "opacity-55" : "")
                        }
                      >
                        <td className="metric-num px-4 py-2.5 text-xs text-muted-foreground">{i + 1}</td>
                        <td className="px-4 py-2.5">
                          <Link
                            to="/wells/$wellId"
                            params={{ wellId: c.id }}
                            className="metric-num text-xs text-primary hover:underline"
                          >
                            {c.id}
                          </Link>
                        </td>
                        <td className="metric-num px-4 py-2.5 text-xs text-steam">{fmtInt(c.steam)}</td>
                        <td className="metric-num px-4 py-2.5 text-xs text-oil">{signed(c.dOil)}</td>
                        <td className="metric-num px-4 py-2.5 text-xs">{signed(c.dSor, 2)}</td>
                        <td className="metric-num px-4 py-2.5 text-xs text-ok">{signed(c.dValue)}</td>
                        <td className="metric-num px-4 py-2.5 text-xs">{c.efficiency}</td>
                        <td className="px-4 py-2.5">
                          <RiskPill risk={c.risk} />
                        </td>
                        <td className="px-4 py-2.5 text-[11px] text-muted-foreground">{c.status}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={
                              "rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase " +
                              (isFunded
                                ? "border-ok/40 bg-ok/10 text-ok"
                                : blocked
                                  ? "border-crit/40 bg-crit/10 text-crit"
                                  : "border-border text-muted-foreground")
                            }
                          >
                            {isFunded ? "funded" : blocked ? "excluded" : "deferred"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>

          <Disclaimer>
            Allocation uses a greedy heuristic over surrogate outputs on synthetic wells, with
            illustrative oil and steam prices. It is a demonstration of the decision structure, not an
            investment recommendation. Real allocation would need calibrated per-well response,
            generator capacity limits, well-integrity constraints and formal economic review.
          </Disclaimer>
        </div>
      </div>
    </AppShell>
  );
}
