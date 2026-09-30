import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";

const AXIS = {
  stroke: "var(--muted-foreground)",
  fontSize: 10,
  fontFamily: "var(--font-mono)",
} as const;

const TOOLTIP_STYLE = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 4,
    fontSize: 11,
    fontFamily: "var(--font-mono)",
  },
  labelStyle: { color: "var(--muted-foreground)", fontSize: 10 },
} as const;

function Grid() {
  return <CartesianGrid stroke="var(--grid)" strokeDasharray="2 4" vertical={false} />;
}

/**
 * Recharts needs a measured container in the browser, so its first (SSR) paint
 * is an empty box. Render an industrial loading skeleton instead of blank
 * space until the chart component has hydrated.
 */
function useChartReady(delayMs = 0) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), delayMs);
    return () => window.clearTimeout(t);
  }, [delayMs]);
  return ready;
}

function ChartSkeleton({ height }: { height: number }) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-sm border border-border/60 bg-panel/40"
      style={{ height }}
      aria-hidden
    >
      <div className="absolute inset-0 flex flex-col justify-between px-1 py-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="h-1.5 w-16 animate-pulse rounded-sm bg-border" />
          <div className="h-1.5 w-10 animate-pulse rounded-sm bg-border/70" />
        </div>
        <div className="flex h-[70%] items-end gap-[3px]">
          {Array.from({ length: 42 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 animate-pulse rounded-t-[1px] bg-border/50"
              style={{
                height: `${22 + Math.abs(Math.sin(i * 1.7)) * 62}%`,
                animationDelay: `${(i % 7) * 90}ms`,
              }}
            />
          ))}
        </div>
        <div className="h-1.5 w-24 self-center animate-pulse rounded-sm bg-border/70" />
      </div>
    </div>
  );
}

function ChartGate({
  ready,
  height,
  children,
}: {
  ready: boolean;
  height: number;
  children: React.ReactNode;
}) {
  return ready ? children : <ChartSkeleton height={height} />;
}

export function TrendChart({
  data,
  xKey,
  lines,
  height = 200,
  refLine,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  lines: { key: string; name: string; color: string }[];
  height?: number;
  refLine?: { y: number; label: string };
}) {
  const ready = useChartReady();
  return (
    <ChartGate ready={ready} height={height}>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
          <Grid />
          <XAxis dataKey={xKey} {...AXIS} tickLine={false} minTickGap={24} />
          <YAxis {...AXIS} tickLine={false} width={44} />
          <Tooltip {...TOOLTIP_STYLE} />
          {lines.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
          {refLine && (
            <ReferenceLine
              y={refLine.y}
              stroke="var(--warn)"
              strokeDasharray="4 4"
              label={{ value: refLine.label, fill: "var(--warn)", fontSize: 10 }}
            />
          )}
          {lines.map((l) => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              name={l.name}
              stroke={l.color}
              strokeWidth={1.8}
              dot={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartGate>
  );
}

export function BandChart({
  data,
  height = 220,
}: {
  data: { day: string; p10: number; p50: number; p90: number }[];
  height?: number;
}) {
  const ready = useChartReady();
  return (
    <ChartGate ready={ready} height={height}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
          <Grid />
          <XAxis dataKey="day" {...AXIS} tickLine={false} minTickGap={24} />
          <YAxis {...AXIS} tickLine={false} width={44} />
          <Tooltip {...TOOLTIP_STYLE} />
          <Area dataKey="p90" name="P90" stroke="none" fill="var(--steam)" fillOpacity={0.18} />
          <Area dataKey="p10" name="P10" stroke="none" fill="var(--background)" fillOpacity={0.9} />
          <Line type="monotone" dataKey="p50" name="P50" stroke="var(--oil)" strokeWidth={2} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </ChartGate>
  );
}

export function BarsChart({
  data,
  xKey,
  bars,
  height = 200,
  stacked,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  bars: { key: string; name: string; color: string }[];
  height?: number;
  stacked?: boolean;
}) {
  const ready = useChartReady();
  return (
    <ChartGate ready={ready} height={height}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
          <Grid />
          <XAxis dataKey={xKey} {...AXIS} tickLine={false} interval={0} />
          <YAxis {...AXIS} tickLine={false} width={44} />
          <Tooltip {...TOOLTIP_STYLE} cursor={{ fill: "var(--secondary)", opacity: 0.4 }} />
          {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
          {bars.map((b) => (
            <Bar
              key={b.key}
              dataKey={b.key}
              name={b.name}
              fill={b.color}
              {...(stacked ? { stackId: "a" } : {})}
              radius={[2, 2, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartGate>
  );
}

export function RiskScatter({
  data,
  height = 280,
}: {
  data: { id: string; likelihood: number; impact: number; risk: string }[];
  height?: number;
}) {
  const ready = useChartReady();
  const colour = (r: string) =>
    r === "high" ? "var(--crit)" : r === "medium" ? "var(--warn)" : "var(--ok)";
  return (
    <ChartGate ready={ready} height={height}>
      <ResponsiveContainer width="100%" height={height}>
        <ScatterChart margin={{ top: 10, right: 16, bottom: 14, left: -8 }}>
        <Grid />
        <XAxis
          type="number"
          dataKey="likelihood"
          name="Failure likelihood"
          domain={[0, 100]}
          {...AXIS}
          label={{ value: "Likelihood", position: "insideBottom", offset: -8, fill: "var(--muted-foreground)", fontSize: 10 }}
        />
        <YAxis
          type="number"
          dataKey="impact"
          name="Production impact"
          domain={[0, 100]}
          {...AXIS}
          width={46}
        />
        <ZAxis range={[90, 90]} />
        <Tooltip {...TOOLTIP_STYLE} formatter={(v: number, n: string) => [v, n]} />
        <ReferenceLine x={66} stroke="var(--warn)" strokeDasharray="3 3" />
        <ReferenceLine y={60} stroke="var(--warn)" strokeDasharray="3 3" />
        <Scatter data={data}>
          {data.map((d) => (
            <Cell key={d.id} fill={colour(d.risk)} />
          ))}
        </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </ChartGate>
  );
}

export const CHART_COLORS = {
  oil: "var(--oil)",
  steam: "var(--steam)",
  water: "var(--water)",
  ok: "var(--ok)",
  warn: "var(--warn)",
  crit: "var(--crit)",
  info: "var(--info)",
} as const;
