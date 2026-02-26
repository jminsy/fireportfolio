'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { FireProjectionPoint } from '@/types/portfolio';

interface Props {
  data: FireProjectionPoint[];
  fireColor: string;
  currency: string;
}

function fmtAxis(n: number, currency: string) {
  const symbol = currency === 'CAD' ? 'C$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  if (n >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${symbol}${(n / 1_000).toFixed(0)}K`;
  return `${symbol}${n}`;
}

function fmtFull(n: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(n);
}

const TOOLTIP_STYLE = {
  background: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#f1f5f9',
};

export default function FireProjectionChart({ data, fireColor, currency }: Props) {
  if (data.length === 0) return null;

  const crossover = data.find((p) => p.netWorth >= p.fireNumber);

  return (
    <div className="rounded-xl bg-[var(--color-surface-800)] p-6">
      <div className="mb-4 flex items-start justify-between">
        <p className="text-xs text-slate-500 uppercase tracking-wide">FIRE Projection</p>
        {crossover ? (
          <p className="text-xs tabular-nums font-medium" style={{ color: fireColor }}>
            FIRE at {crossover.age} &middot; {crossover.year}
          </p>
        ) : (
          <p className="text-xs text-slate-500">Increase savings to reach FIRE</p>
        )}
      </div>

      <div className="h-48 sm:h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="age"
              tick={{ fill: '#475569', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={(v) => fmtAxis(v, currency)}
              tick={{ fill: '#475569', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={60}
            />
            <Tooltip
              formatter={(value: number, name: string) => [
                fmtFull(value, currency),
                name === 'netWorth' ? 'Net Worth' : 'FIRE Target',
              ]}
              labelFormatter={(age) => `Age ${age}`}
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: '#f1f5f9' }}
              labelStyle={{ color: '#94a3b8' }}
            />
            {crossover && (
              <ReferenceLine
                x={crossover.age}
                stroke={fireColor}
                strokeDasharray="4 4"
                strokeOpacity={0.4}
              />
            )}
            {/* FIRE target line — dashed */}
            <Line
              type="monotone"
              dataKey="fireNumber"
              stroke={fireColor}
              strokeWidth={1.5}
              strokeDasharray="5 3"
              dot={false}
              name="fireNumber"
            />
            {/* Net worth trajectory */}
            <Line
              type="monotone"
              dataKey="netWorth"
              stroke="#22c55e"
              strokeWidth={2}
              dot={false}
              name="netWorth"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex items-center gap-5 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 rounded bg-[#22c55e]" />
          Net Worth
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-px w-4"
            style={{ borderTop: `1.5px dashed ${fireColor}` }}
          />
          FIRE Target
        </span>
      </div>
    </div>
  );
}
