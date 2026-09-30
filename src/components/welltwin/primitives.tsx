import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, type RiskBand, type WellStatus } from "@/lib/demo/wells";
import type { Severity } from "@/lib/demo/ops";

export function Panel({
  title,
  subtitle,
  right,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-md border border-border bg-panel shadow-sm",
        className,
      )}
    >
      {(title || right) && (
        <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-2.5">
          <div>
            {title && <h2 className="label-caps text-foreground/90">{title}</h2>}
            {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Kpi({
  label,
  value,
  unit,
  delta,
  tone = "default",
  hint,
}: {
  label: string;
  value: string | number;
  unit?: string;
  delta?: string;
  tone?: "default" | "ok" | "warn" | "crit" | "steam" | "oil" | undefined;
  hint?: string | undefined;
}) {
  const toneClass = {
    default: "text-foreground",
    oil: "text-oil",
    ok: "text-ok",
    warn: "text-warn",
    crit: "text-crit",
    steam: "text-steam",
  }[tone];
  return (
    <div className="rounded-md border border-border bg-card px-3.5 py-3">
      <div className="label-caps">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className={cn("metric-num text-2xl font-semibold", toneClass)}>{value}</span>
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>
      {delta && <div className="mt-1 metric-num text-xs text-muted-foreground">{delta}</div>}
      {hint && <div className="mt-1 text-[11px] leading-snug text-muted-foreground">{hint}</div>}
    </div>
  );
}

const STATUS_TONE: Record<WellStatus, string> = {
  producing: "border-ok/40 bg-ok/12 text-ok",
  steaming: "border-steam/40 bg-steam/12 text-steam",
  soaking: "border-info/40 bg-info/12 text-info",
  down: "border-crit/45 bg-crit/12 text-crit",
  workover: "border-warn/45 bg-warn/12 text-warn",
};

export function StatusPill({ status }: { status: WellStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider",
        STATUS_TONE[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current scan-pulse" />
      {STATUS_LABEL[status]}
    </span>
  );
}

const RISK_TONE: Record<RiskBand, string> = {
  low: "border-ok/40 bg-ok/12 text-ok",
  medium: "border-warn/45 bg-warn/12 text-warn",
  high: "border-crit/45 bg-crit/12 text-crit",
};

export function RiskPill({ risk, score }: { risk: RiskBand; score?: number }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider",
        RISK_TONE[risk],
      )}
    >
      {risk}
      {score !== undefined && <span className="ml-1.5 opacity-80">{score}</span>}
    </span>
  );
}

const SEV_TONE: Record<Severity, string> = {
  critical: "border-crit/50 bg-crit/15 text-crit",
  high: "border-crit/35 bg-crit/10 text-crit",
  medium: "border-warn/45 bg-warn/12 text-warn",
  low: "border-info/40 bg-info/12 text-info",
};

export function SeverityPill({ severity }: { severity: Severity }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider",
        SEV_TONE[severity],
      )}
    >
      {severity}
    </span>
  );
}

export function Meter({
  value,
  max = 100,
  tone = "steam",
  label,
}: {
  value: number;
  max?: number;
  tone?: "steam" | "oil" | "ok" | "warn" | "crit";
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const bar = {
    steam: "bg-steam",
    oil: "bg-oil",
    ok: "bg-ok",
    warn: "bg-warn",
    crit: "bg-crit",
  }[tone];
  return (
    <div>
      {label && (
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="label-caps">{label}</span>
          <span className="metric-num text-foreground/80">{value}</span>
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function DemoBanner({ variant = "app" }: { variant?: "app" | "public" }) {
  return (
    <div className="hatch-warn border-b border-warn/30">
      <div
        className={cn(
          "mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-1.5 text-center",
          variant === "public" ? "max-w-7xl" : "",
        )}
      >
        <span className="rounded-sm border border-warn/50 bg-warn/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-warn">
          Demo · synthetic data
        </span>
        <span className="text-[11px] text-foreground/80">
          Prototype for SIH PS 26120. All values are generated by a deterministic mock engine — no live
          Oil India Limited or SCADA data. Engineering validation required before any operational use.
        </span>
      </div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn("max-w-3xl", className)}>
      {eyebrow && <div className="label-caps text-primary">{eyebrow}</div>}
      <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      {description && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  );
}

export function DataRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/60 py-1.5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="metric-num text-xs text-foreground">{value}</span>
    </div>
  );
}

export function Disclaimer({ children }: { children?: ReactNode }) {
  return (
    <p className="rounded-md border border-border bg-card/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
      {children ??
        "Illustrative output of a simplified surrogate model on synthetic data. Not a field prediction; independent engineering validation and field calibration are required before deployment."}
    </p>
  );
}
