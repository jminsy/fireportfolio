'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { TYPE_COLORS, TYPE_LABELS } from '@/lib/config/asset-colors';
import type { AssetType } from '@/types/portfolio';

export interface DiversitySlice {
  type: AssetType;
  value: number;
  percentage: number;
}

interface Props {
  data: DiversitySlice[];
  currency: string;
}

function fmt(n: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(n);
}

export default function PortfolioDiversityChart({ data, currency }: Props) {
  if (data.length === 0) return null;

  return (
    <div className="rounded-xl bg-[var(--color-surface-800)] p-6">
      <p className="text-xs text-slate-500 uppercase tracking-wide mb-4">Diversification</p>

      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
        {/* Donut */}
        <div className="w-48 h-48 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius="60%"
                outerRadius="80%"
                dataKey="value"
                paddingAngle={2}
                strokeWidth={0}
              >
                {data.map((slice) => (
                  <Cell key={slice.type} fill={TYPE_COLORS[slice.type]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => fmt(value, currency)}
                labelFormatter={(_, payload) =>
                  payload?.[0] ? TYPE_LABELS[payload[0].payload.type as AssetType] : ''
                }
                contentStyle={{
                  background: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#f1f5f9',
                }}
                itemStyle={{ color: '#f1f5f9' }}
                labelStyle={{ color: '#94a3b8' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <ul className="flex-1 w-full space-y-2">
          {data.map((slice) => (
            <li key={slice.type} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ background: TYPE_COLORS[slice.type] }}
                />
                <span className="text-slate-300">{TYPE_LABELS[slice.type]}</span>
              </span>
              <span className="tabular-nums text-slate-400">
                {slice.percentage.toFixed(1)}%
                <span className="ml-2 text-slate-500">{fmt(slice.value, currency)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
