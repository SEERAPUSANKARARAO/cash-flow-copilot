"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ForecastResult } from "@/lib/forecast";
import { inr, inrCompact, shortDate } from "@/lib/format";

// Concrete hex — NOT CSS vars. Recharts renders colours as SVG attributes, and
// var() does not resolve reliably in SVG (esp. gradient stops), which left the
// balance area invisible. These tones read well on both light and dark themes.
const C = {
  ok: "#6366f1", // indigo — cash safely above buffer
  low: "#ef4444", // red — dips below buffer
  buffer: "#f59e0b", // amber — safety buffer line
  grid: "rgba(148,163,184,0.22)",
  axis: "#94a3b8",
};

interface TooltipEntry {
  payload: { date: string; balance: number; inflow: number; outflow: number };
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="card px-3 py-2 text-xs shadow-lg">
      <div className="font-semibold">{shortDate(p.date)}</div>
      <div className="mt-1 tabular-nums">Balance: {inr(p.balance)}</div>
      {p.inflow > 0 && (
        <div className="tabular-nums text-[var(--positive)]">
          + {inr(p.inflow)} in
        </div>
      )}
      {p.outflow > 0 && (
        <div className="tabular-nums text-[var(--danger)]">
          − {inr(p.outflow)} out
        </div>
      )}
    </div>
  );
}

export default function ForecastChart({ f }: { f: ForecastResult }) {
  const belowBuffer = f.minBalance < f.safetyBuffer;
  const stroke = belowBuffer ? C.low : C.ok;

  return (
    <div className="card p-5">
      <div className="flex items-baseline justify-between">
        <div>
          <h2 className="text-base font-semibold">
            Cash-flow forecast · next {f.horizonDays} days
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Assumes customers pay ~{f.paymentDelayDays} days after the due date.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-4 rounded-full"
              style={{ background: stroke }}
            />
            Projected cash
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-0 w-4 border-t-2 border-dashed"
              style={{ borderColor: C.buffer }}
            />
            Safety buffer
          </span>
        </div>
      </div>

      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={f.points}
            margin={{ top: 8, right: 8, bottom: 0, left: 4 }}
          >
            <defs>
              <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.28} />
                <stop offset="100%" stopColor={stroke} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={shortDate}
              tick={{ fill: C.axis, fontSize: 11 }}
              interval={9}
              tickLine={false}
              axisLine={{ stroke: C.grid }}
            />
            <YAxis
              tickFormatter={(v) => inrCompact(Number(v))}
              tick={{ fill: C.axis, fontSize: 11 }}
              width={54}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<ChartTooltip />} />
            <ReferenceLine y={f.safetyBuffer} stroke={C.buffer} strokeDasharray="5 4" />
            <ReferenceLine y={0} stroke={C.grid} />
            <Area
              type="monotone"
              dataKey="balance"
              stroke={stroke}
              strokeWidth={2}
              fill="url(#balanceFill)"
            />
            {belowBuffer && (
              <ReferenceDot
                x={f.minBalanceDate}
                y={f.minBalance}
                r={5}
                fill={C.low}
                stroke="#fff"
                strokeWidth={2}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {f.shortfall && (
        <div className="mt-3 rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">
          Cash dips to <strong>{inr(f.minBalance)}</strong> on{" "}
          <strong>{shortDate(f.minBalanceDate)}</strong> —{" "}
          <strong>{inr(f.shortfall.amount)}</strong> below your safety buffer.
        </div>
      )}
    </div>
  );
}
