import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/welltwin/public-shell";
import { Panel, SectionHeading } from "@/components/welltwin/primitives";
import { HERO_WELL_ID, WELLS } from "@/lib/demo/wells";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About & Demo Guide — WellTwin AI prototype scope and limits" },
      {
        name: "description",
        content:
          "What WellTwin AI is, what it deliberately is not, how the synthetic data is generated, the demo credentials, and a suggested walkthrough order for evaluators.",
      },
      { property: "og:title", content: "About & Demo Guide — WellTwin AI" },
      {
        property: "og:description",
        content:
          "Scope, honest limitations, synthetic data method and a five-minute evaluator walkthrough of the prototype.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <PublicShell>
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <SectionHeading
            eyebrow="About & demo guide"
            title="A prototype that is honest about being a prototype."
            description="WellTwin AI was built to answer problem statement 26120 with a working decision workflow rather than a slide deck. It is a demonstration on synthetic data and it says so on every screen."
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl space-y-8 px-4 py-14">
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="What this build does">
            <ul className="space-y-2">
              {[
                "Models a full CSS cycle from steam design through soak to production decline.",
                "Couples that inflow to a rod-pump model so fillage and rod loading respond to reservoir changes.",
                "Lets an operator test scenarios side by side before committing a cycle.",
                "Ranks field-wide opportunities under a steam constraint.",
                "Turns a model output into a guard-railed recommendation with an accept/reject audit trail.",
                "Exposes data quality, model drift and feature-level explanations alongside every number.",
              ].map((t) => (
                <li key={t} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-ok" />
                  {t}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="What this build is not">
            <ul className="space-y-2">
              {[
                "Not connected to Oil India Limited systems, SCADA, historians or any proprietary dataset.",
                "Not a calibrated reservoir simulator; the CSS model is a reduced-order surrogate.",
                "Not validated against measured field response, so no accuracy claim is made.",
                "Not a control system; nothing here writes a set-point to any equipment.",
                "Not a security implementation; the sign-in is a mock client-side gate for the demo.",
                "Not a commercial product or an endorsement by any operator.",
              ].map((t) => (
                <li key={t} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-crit" />
                  {t}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <Panel title="How the synthetic data works">
          <div className="grid gap-4 md:grid-cols-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              A seeded pseudo-random generator derives every well property from a stable string key,
              so {WELLS.length} wells, their telemetry traces, cycle histories, alerts and work orders
              are identical on every machine and every reload. Relationships between quantities are
              enforced rather than random: water cut climbs through a cycle, steam-oil ratio follows
              tonnage and response, failure risk follows rod loading and low fillage, and health score
              is the inverse of risk.
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {HERO_WELL_ID} is the scripted demo well. It carries a deliberate, diagnosable fault:
              production has fallen while the annular fluid level has risen and fillage has decayed to
              63%. That signature is a lift problem, not depletion, and the twin, the explainability
              view and the recommendation all resolve to the same conclusion — which is the point of
              the walkthrough.
            </p>
          </div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <Panel title="Demo access">
            <p className="text-sm leading-relaxed text-muted-foreground">
              On the sign-in page, use the <span className="font-medium text-foreground">Use demo credentials</span>{" "}
              button — it fills the demo account and signs you in with one click.
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Signing in stores a local demo session in your browser and opens the Command Center. No
              account is created and nothing leaves your device.
            </p>
            <Button asChild className="mt-4 w-full">
              <Link to="/login">Sign in to the demo</Link>
            </Button>
          </Panel>

          <Panel title="Suggested walkthrough for evaluators" subtitle="Roughly five minutes end to end">
            <ol className="space-y-2.5">
              {[
                ["Command Center", "See the field state and notice BGW-08 flagged with a high-severity fillage alert."],
                ["Alerts & Risk", "Open ALM-1041, read the signature, and acknowledge it."],
                ["Well BGW-08 → Digital Twin", "Inspect the well-to-surface schematic and modelled vs measured channels."],
                ["Model Explainability", "Confirm the diagnosis is a lift problem, not reservoir depletion."],
                ["What-If Simulator", "Lower pump speed, lengthen the stroke, and compare against baseline."],
                ["Operator Recommendation", "Accept REC-2207 with the guardrails shown, creating an audit entry."],
                ["Reports", "Generate and download the cycle performance report."],
              ].map(([t, b], i) => (
                <li key={t} className="flex gap-3">
                  <span className="metric-num shrink-0 text-primary">{i + 1}</span>
                  <span className="text-xs leading-relaxed">
                    <span className="font-semibold text-foreground">{t}</span>
                    <span className="text-muted-foreground"> — {b}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[11px] text-muted-foreground">
              The Judge Demo screen inside the app runs this same path with direct links at each step.
            </p>
          </Panel>
        </div>

        <Panel title="Attribution and responsible-use statement">
          <p className="text-xs leading-relaxed text-muted-foreground">
            The Baghewala field and Oil India Limited are referenced only to describe the problem
            context of Smart India Hackathon problem statement 26120. This prototype is an independent
            student work, uses no operator data, and carries no endorsement. Nothing shown should be
            read as a performance claim about any real asset. Any modelled uplift figure in this
            product is an output of a simplified surrogate on fabricated inputs, and full engineering
            validation, field calibration and management of change would be required before any of it
            informed a real operating decision.
          </p>
        </Panel>
      </section>
    </PublicShell>
  );
}
