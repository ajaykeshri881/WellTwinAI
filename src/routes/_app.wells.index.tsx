import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/welltwin/app-shell";
import { FieldMap } from "@/components/welltwin/field-map";
import { Disclaimer, Meter, Panel, RiskPill, StatusPill } from "@/components/welltwin/primitives";
import {
  PAD_LIST,
  RISK_LIST,
  STATUS_LABEL,
  STATUS_LIST,
  WELLS,
  type RiskBand,
  type WellStatus,
} from "@/lib/demo/wells";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/wells/")({
  head: () => ({
    meta: [
      { title: "Wells — WellTwin AI field register" },
      {
        name: "description",
        content:
          "Searchable register of the 12 synthetic heavy-oil wells in the WellTwin AI demo, with status, rate, water cut, steam-oil ratio, pump fillage and risk score.",
      },
      { property: "og:title", content: "Wells — WellTwin AI field register" },
      { property: "og:description", content: "Filter and sort the synthetic well register by pad, status and risk." },
    ],
  }),
  component: WellsPage,
});

type SortKey = "id" | "oilRateBopd" | "waterCutPct" | "sor" | "riskScore" | "fillage";

function WellsPage() {
  const [q, setQ] = useState("");
  const [pad, setPad] = useState<string>("all");
  const [status, setStatus] = useState<WellStatus | "all">("all");
  const [risk, setRisk] = useState<RiskBand | "all">("all");
  const [sort, setSort] = useState<SortKey>("riskScore");
  const [asc, setAsc] = useState(false);
  const [view, setView] = useState<"table" | "map">("table");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = WELLS.filter(
      (w) =>
        (!term || w.id.toLowerCase().includes(term) || w.pad.toLowerCase().includes(term)) &&
        (pad === "all" || w.pad === pad) &&
        (status === "all" || w.status === status) &&
        (risk === "all" || w.risk === risk),
    );
    const val = (w: (typeof WELLS)[number]) =>
      sort === "id" ? w.id : sort === "fillage" ? w.srp.fillagePct : (w[sort] as number);
    return out.sort((a, b) => {
      const av = val(a);
      const bv = val(b);
      const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return asc ? cmp : -cmp;
    });
  }, [q, pad, status, risk, sort, asc]);

  const cols: { key: SortKey; label: string }[] = [
    { key: "id", label: "Well" },
    { key: "oilRateBopd", label: "Oil bopd" },
    { key: "waterCutPct", label: "Water cut" },
    { key: "sor", label: "SOR" },
    { key: "fillage", label: "Fillage" },
    { key: "riskScore", label: "Risk" },
  ];

  return (
    <AppShell
      title="Wells"
      subtitle={`${rows.length} of ${WELLS.length} synthetic wells shown. Click a row to open the well twin.`}
      actions={
        <div className="flex gap-1 rounded-sm border border-border p-0.5">
          {(["table", "map"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider",
                view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v}
            </button>
          ))}
        </div>
      }
    >
      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search well or pad…"
              className="h-8 bg-secondary pl-8 font-mono text-xs"
            />
          </div>
          <Filter label="Pad" value={pad} onChange={setPad} options={["all", ...PAD_LIST]} />
          <Filter
            label="Status"
            value={status}
            onChange={(v) => setStatus(v as WellStatus | "all")}
            options={["all", ...STATUS_LIST]}
            render={(v) => (v === "all" ? "all" : STATUS_LABEL[v as WellStatus])}
          />
          <Filter label="Risk" value={risk} onChange={(v) => setRisk(v as RiskBand | "all")} options={["all", ...RISK_LIST]} />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQ("");
              setPad("all");
              setStatus("all");
              setRisk("all");
            }}
          >
            Clear filters
          </Button>
        </div>
      </Panel>

      {view === "map" ? (
        <div className="mt-4">
          <Panel title="Schematic field layout" subtitle="Filtered wells only">
            <FieldMap wells={rows} height={420} />
          </Panel>
        </div>
      ) : (
        <div className="mt-4">
          <Panel bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    {cols.map((c) => (
                      <th key={c.key} className="px-4 py-2">
                        <button
                          onClick={() => {
                            if (sort === c.key) setAsc(!asc);
                            else {
                              setSort(c.key);
                              setAsc(false);
                            }
                          }}
                          className="label-caps hover:text-foreground"
                        >
                          {c.label}
                          {sort === c.key && <span className="ml-1">{asc ? "▲" : "▼"}</span>}
                        </button>
                      </th>
                    ))}
                    <th className="px-4 py-2 label-caps">Status</th>
                    <th className="px-4 py-2 label-caps">Cycle</th>
                    <th className="px-4 py-2 label-caps">Health</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((w) => (
                    <tr key={w.id} className="border-b border-border/60 last:border-0 hover:bg-secondary/50">
                      <td className="px-4 py-2.5">
                        <Link
                          to="/wells/$wellId"
                          params={{ wellId: w.id }}
                          className="metric-num text-xs text-primary hover:underline"
                        >
                          {w.id}
                        </Link>
                        <div className="text-[11px] text-muted-foreground">{w.pad}</div>
                      </td>
                      <td className="metric-num px-4 py-2.5 text-xs text-oil">{w.oilRateBopd}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{w.waterCutPct}%</td>
                      <td className="metric-num px-4 py-2.5 text-xs text-steam">{w.sor}</td>
                      <td className="metric-num px-4 py-2.5 text-xs">{w.srp.fillagePct}%</td>
                      <td className="px-4 py-2.5">
                        <RiskPill risk={w.risk} score={w.riskScore} />
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusPill status={w.status} />
                      </td>
                      <td className="metric-num px-4 py-2.5 text-xs text-muted-foreground">
                        #{w.cycleNumber} · d{w.cycleDay}
                      </td>
                      <td className="w-32 px-4 py-2.5">
                        <Meter
                          value={w.healthScore}
                          tone={w.healthScore > 70 ? "ok" : w.healthScore > 45 ? "warn" : "crit"}
                        />
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-xs text-muted-foreground">
                        No wells match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      <div className="mt-4">
        <Disclaimer />
      </div>
    </AppShell>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
  render,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  render?: (v: string) => string;
}) {
  return (
    <label className="block">
      <span className="label-caps">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block h-8 rounded-sm border border-input bg-secondary px-2 font-mono text-xs text-foreground"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {render ? render(o) : o}
          </option>
        ))}
      </select>
    </label>
  );
}
