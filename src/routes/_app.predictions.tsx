import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/welltwin/app-shell";
import { BandChart, BarsChart, CHART_COLORS } from "@/components/welltwin/charts";
import { Disclaimer, Kpi, Meter, Panel, RiskPill } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS, forecast, getWell } from "@/lib/demo/wells";
import { defaultInputs, simulate } from "@/lib/demo/twin";
import { fmtInt, fmtNum } from "@/lib/demo/formats";

export const Route = createFileRoute("/_app/predictions")({
  head: () => ({
    meta: [
      { title: "Predictions — WellTwin AI forecasts and failure risk" },
      {
        name: "description",
        content:
          "Thirty-day P10/P50/P90 production forecasts, 30-day rod pump failure probability and deferred-production exposure across the synthetic field.",
      },
      { property: "og:title", content: "Predictions — WellTwin AI" },
      { property: "og:description", content: "Where production and equipment are heading, with uncertainty shown rather than hidden." },
    ],
  }),
  component: PredictionsPage,
});

function PredictionsPage() {
  const [wellId, setWellId] = useState(HERO_WELL_ID);
  const w = getWell(wellId)!;
  const fc = forecast(w.id, 30);
  const horizonP50 = fc.reduce((s, d) => s + d.p50, 0);
  const horizonP10 = fc.reduce((s, d) => s + d.p10, 0);
  const horizonP90 = fc.reduce((s, d) => s + d.p90, 0);

  const failureRows = WELLS.map((x) => {
    const o = simulate(x.id, defaultInputs(x.id));
    return {
      id: x.id,
      risk: x.risk,
      failure: o.failureRiskPct,
      fillage: x.srp.fillagePct,
      rod: x.srp.rodStressPct,
      days: x.srp.lastFailureDays,
      exposure: Math.round(x.oilRateBopd * 12),
    };
  }).sort((a, b) => b.failure - a.failure);

  const chart = failureRows.map((r) => ({ id: r.id, failure: r.failure, exposure: Math.round(r.exposure / 20) }));
  const fieldDeferred = WELLS.reduce((s, x) => s + Math.max(0, x.targetRateBopd - x.oilRateBopd), 0);

  return (
    <AppShell
      title="Predictions"
      subtitle="Forecast and failure-risk outputs from the synthetic models, with uncertainty shown explicitly."
      actions={
        <select
          value={wellId}
          onChange={(e) => setWellId(e.target.value)}
          className="h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs"
        >
          {WELLS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.id}
            </option>
          ))}
        </select>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi label="30-day P50 oil" value={fmtInt(horizonP50)} unit="bbl" tone="oil" />
        <Kpi label="P10 – P90 range" value={`${fmtInt(horizonP10)}–${fmtInt(horizonP90)}`} unit="bbl" />
        <Kpi label="Wells at >50% failure risk" value={failureRows.filter((r) => r.failure > 50).length} tone="crit" />
        <Kpi label="Field deferred rate" value={fmtNum(fieldDeferred, 0)} unit="bopd" tone="warn" />
        <Kpi label="Forecast model" value="DCA + residual" />
        <Kpi label="Reported MAE" value="5.4" unit="bopd" delta="synthetic back-test" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Panel title={`${w.id} · 30-day rate forecast`} subtitle="P50 line with the P10–P90 uncertainty band">
          <BandChart data={fc} height={260} />
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            The band widens with horizon because the residual model's variance grows. A forecast whose
            band is narrower than the last month of measurement scatter should be treated as suspect,
            not as precision.
          </p>
        </Panel>
        <Panel title="Forecast assumptions">
          {[
            ["Method", "Exponential decline + learned residual"],
            ["Horizon", "30 days"],
            ["Refit cadence", "Daily on synthetic data"],
            ["Inputs", "Rate history, cycle day, steam events, fillage"],
            ["Excluded", "Facility outages, weather, market curtailment"],
            ["Uncertainty", "Empirical residual spread, widening with horizon"],
          ].map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-4 border-b border-border/60 py-2 last:border-0">
              <span className="text-xs text-muted-foreground">{k}</span>
              <span className="text-right text-xs">{v}</span>
            </div>
          ))}
          <div className="mt-3">
            <Disclaimer>
              Forecasts are produced by a demonstration model on fabricated history. No accuracy claim
              is made for any real well, and the quoted error metric comes from a synthetic back-test.
            </Disclaimer>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_1.3fr]">
        <Panel title="Failure risk vs production exposure" subtitle="Risk (%) against exposed rate (bbl ÷ 20 over 12 days)">
          <BarsChart
            data={chart}
            xKey="id"
            height={240}
            bars={[
              { key: "failure", name: "30-day failure risk (%)", color: CHART_COLORS.crit },
              { key: "exposure", name: "Exposed production", color: CHART_COLORS.oil },
            ]}
          />
        </Panel>

        <Panel title="Predicted equipment failures" subtitle="Ranked by 30-day probability" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-border">
                  {["Well", "30-day risk", "Fillage", "Rod load", "Days since failure", "Exposure bbl", "Band"].map((h) => (
                    <th key={h} className="px-4 py-2 label-caps">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {failureRows.map((r) => (
                  <tr key={r.id} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                    <td className="px-4 py-2.5">
                      <Link to="/wells/$wellId" params={{ wellId: r.id }} className="metric-num text-xs text-primary hover:underline">
                        {r.id}
                      </Link>
                    </td>
                    <td className="w-32 px-4 py-2.5">
                      <Meter value={r.failure} tone={r.failure > 60 ? "crit" : r.failure > 35 ? "warn" : "ok"} />
                      <span className="metric-num text-[10px] text-muted-foreground">{r.failure}%</span>
                    </td>
                    <td className={"metric-num px-4 py-2.5 text-xs " + (r.fillage < 65 ? "text-crit" : "")}>{r.fillage}%</td>
                    <td className={"metric-num px-4 py-2.5 text-xs " + (r.rod > 82 ? "text-crit" : "")}>{r.rod}%</td>
                    <td className="metric-num px-4 py-2.5 text-xs">{r.days}</td>
                    <td className="metric-num px-4 py-2.5 text-xs text-oil">{fmtInt(r.exposure)}</td>
                    <td className="px-4 py-2.5">
                      <RiskPill risk={r.risk} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/maintenance" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
          Plan maintenance from these predictions
        </Link>
        <Link to="/explainability" className="rounded-sm border border-border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider hover:bg-secondary">
          See what drives the risk score
        </Link>
      </div>
    </AppShell>
  );
}
