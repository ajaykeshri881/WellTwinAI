import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { AppShell } from "@/components/welltwin/app-shell";
import { DataRow, Disclaimer, Panel } from "@/components/welltwin/primitives";
import { getSession } from "@/lib/demo/auth";
import { useWorkflow } from "@/lib/demo/store";
import { fmtDateTime } from "@/lib/demo/formats";
import { HERO_WELL_ID, WELLS } from "@/lib/demo/wells";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — WellTwin AI demo preferences" },
      {
        name: "description",
        content:
          "Demo preferences for the WellTwin AI prototype: economic assumptions, guardrail thresholds, alert routing and workflow reset, all stored locally in the browser.",
      },
      { property: "og:title", content: "Settings — WellTwin AI demo preferences" },
      { property: "og:description", content: "Adjust the illustrative assumptions and guardrails used across the prototype." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { state, reset } = useWorkflow();
  const session = getSession();

  const [oilPrice, setOilPrice] = useState(6200);
  const [steamCost, setSteamCost] = useState(1450);
  const [sorTarget, setSorTarget] = useState(4.6);
  const [rodLimit, setRodLimit] = useState(82);
  const [fillageFloor, setFillageFloor] = useState(70);
  const [autoAccept, setAutoAccept] = useState(false);
  const [emailDigest, setEmailDigest] = useState(true);
  const [units, setUnits] = useState<"field" | "metric">("field");

  return (
    <AppShell
      title="Settings"
      subtitle="Preferences for this demonstration. Values are illustrative and are not written to any server."
      actions={
        <Button size="sm" onClick={() => toast.success("Demo preferences saved for this session")}>
          Save preferences
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Economic assumptions" subtitle="Used by the twin's net-value calculation — illustrative figures only">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs">Oil realisation</span>
              <span className="metric-num text-xs text-primary">₹ {oilPrice} / bbl</span>
            </div>
            <Slider className="mt-2" value={[oilPrice]} min={3000} max={9000} step={50} onValueChange={(v) => setOilPrice(v[0]!)} />
          </div>
          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs">Steam cost</span>
              <span className="metric-num text-xs text-primary">₹ {steamCost} / t</span>
            </div>
            <Slider className="mt-2" value={[steamCost]} min={600} max={3000} step={25} onValueChange={(v) => setSteamCost(v[0]!)} />
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            These are placeholder prices chosen to make the trade-offs visible. Real economics would come
            from the operator's own realisation and fuel-cost basis.
          </p>
        </Panel>

        <Panel title="Guardrails" subtitle="Hard limits the optimiser will not cross">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-xs">SOR target</span>
              <span className="metric-num text-xs text-primary">{sorTarget.toFixed(1)}</span>
            </div>
            <Slider className="mt-2" value={[sorTarget]} min={2} max={8} step={0.1} onValueChange={(v) => setSorTarget(v[0]!)} />
          </div>
          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs">Rod loading ceiling</span>
              <span className="metric-num text-xs text-primary">{rodLimit}%</span>
            </div>
            <Slider className="mt-2" value={[rodLimit]} min={60} max={95} step={1} onValueChange={(v) => setRodLimit(v[0]!)} />
          </div>
          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs">Fillage floor</span>
              <span className="metric-num text-xs text-primary">{fillageFloor}%</span>
            </div>
            <Slider className="mt-2" value={[fillageFloor]} min={50} max={90} step={1} onValueChange={(v) => setFillageFloor(v[0]!)} />
          </div>
        </Panel>

        <Panel title="Workflow and routing">
          <label className="flex items-center justify-between gap-4 border-b border-border/60 py-3">
            <span className="text-xs">
              Auto-accept low-risk recommendations
              <span className="mt-0.5 block text-[10px] text-muted-foreground">Disabled in the demo — a human always approves</span>
            </span>
            <Switch
              checked={autoAccept}
              onCheckedChange={(v) => {
                setAutoAccept(v);
                if (v) toast.warning("Auto-accept is illustrative only; every action still needs approval in this demo.");
              }}
            />
          </label>
          <label className="flex items-center justify-between gap-4 border-b border-border/60 py-3">
            <span className="text-xs">
              Daily brief digest
              <span className="mt-0.5 block text-[10px] text-muted-foreground">Mock toggle — no email is sent</span>
            </span>
            <Switch checked={emailDigest} onCheckedChange={setEmailDigest} />
          </label>
          <div className="py-3">
            <span className="label-caps">Unit system</span>
            <div className="mt-1.5 flex gap-2">
              {(["field", "metric"] as const).map((u) => (
                <Button key={u} size="sm" variant={units === u ? "default" : "outline"} onClick={() => setUnits(u)}>
                  {u === "field" ? "Field (bbl, °F)" : "Metric (m³, °C)"}
                </Button>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Display preference only; the demo renders field units throughout.
            </p>
          </div>
        </Panel>

        <Panel title="Demo session">
          <DataRow label="Signed in as" value={session?.email ?? "—"} />
          <DataRow label="Role" value="Production engineer (demo)" />
          <DataRow label="Signed in at" value={session ? fmtDateTime(session.signedInAt) : "—"} />
          <DataRow label="Field" value="Baghewala (synthetic analogue)" />
          <DataRow label="Wells modelled" value={WELLS.length} />
          <DataRow label="Hero demo well" value={HERO_WELL_ID} />
        </Panel>

        <Panel title="Local demo state" subtitle="Alert, recommendation and work-order actions are stored in this browser only">
          <DataRow label="Alert actions" value={Object.keys(state.alerts).length} />
          <DataRow label="Recommendation actions" value={Object.keys(state.recs).length} />
          <DataRow label="Work-order moves" value={Object.keys(state.jobs).length} />
          <DataRow label="Audit entries" value={state.log.length} />
          <Button
            variant="outline"
            size="sm"
            className="mt-4 w-full"
            onClick={() => {
              reset();
              toast.success("Demo workflow state cleared");
            }}
          >
            Reset demo workflow state
          </Button>
        </Panel>

        <Panel title="Scope and responsibility">
          <p className="text-xs leading-relaxed text-muted-foreground">
            This prototype was built for Smart India Hackathon problem statement 26120. It runs entirely
            on a deterministic synthetic data engine. It does not connect to any historian, SCADA system
            or operator dataset, and it must not be used to make operating decisions.
          </p>
          <div className="mt-3">
            <Disclaimer />
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
