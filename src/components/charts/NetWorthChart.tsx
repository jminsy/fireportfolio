'use client';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';

export interface NetWorthPoint {
  date: string;       // ISO string
  totalValue: number;
}

interface Props {
  data: NetWorthPoint[];
  fireNumber: number;
  fireColor: string;
  currency: string;
}

function fmtCurrency(n: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
}

function fmtDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(iso));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label, currency }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs">
      <p className="text-slate-400 mb-1">{label}</p>
      <p className="font-semibold tabular-nums text-white">
        {fmtCurrency(payload[0].value, currency)}
      </p>
    </div>
  );
}

export default function NetWorthChart({ data, fireNumber, fireColor, currency }: Props) {
  if (data.length < 2) {
    return (
      <div className="rounded-xl bg-[var(--color-surface-800)] p-6">
        <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">Net Worth Over Time</p>
        <p className="text-sm text-slate-500">Not enough data yet &mdash; check back after tomorrow&apos;s price refresh.</p>
      </div>
    );
  }

  const chartData = data.map(d => ({ date: fmtDate(d.date), value: d.totalValue }));

  // Y-axis domain: pad 10% below min, show FIRE number if above max
  const values = data.map(d => d.totalValue);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values, fireNumber);
  const pad = (maxVal - minVal) * 0.1;
  const yMin = Math.max(0, Math.floor((minVal - pad) / 1000) * 1000);
  const yMax = Math.ceil((maxVal + pad) / 1000) * 1000;

  return (
    <div className="rounded-xl bg-[var(--color-surface-800)] p-6">
      <p className="text-xs text-slate-500 uppercase tracking-wide mb-4">Net Worth Over Time</p>
      <div className="h-40 sm:h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[yMin, yMax]}
              tickFormatter={n => fmtCurrency(n, currency)}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              width={56}
            />
            <Tooltip content={<CustomTooltip currency={currency} />} />
            <ReferenceLine
              y={fireNumber}
              stroke={fireColor}
              strokeDasharray="4 3"
              strokeOpacity={0.5}
              label={{ value: 'FIRE', position: 'insideTopRight', fontSize: 10, fill: fireColor }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={fireColor}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: fireColor, strokeWidth: 0 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
