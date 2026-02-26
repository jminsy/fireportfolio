"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateAsset, deleteAsset } from "@/app/actions/assets";
import EditChat from "@/components/EditChat";
import { toast } from "@/lib/toast";
import { TYPE_COLORS } from "@/lib/config/asset-colors";
import type { AssetType } from "@/types/portfolio";
import type { Tables } from "@/lib/supabase/database.types";

type Asset = Tables<"assets">;

export default function AssetList({ assets }: { assets: Asset[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const editingAsset = assets.find((a) => a.id === editingId) ?? null;
  const totalValue = assets.reduce((sum, a) => sum + a.quantity * (a.current_price ?? 0), 0);

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);

  function refresh() { router.refresh(); }

  return (
    <>
      <ul className="space-y-2">
        {assets.map((a) => (
          <ViewRow
            key={a.id}
            asset={a}
            totalValue={totalValue}
            fmt={fmt}
            onEdit={() => setEditingId(a.id)}
            isPending={isPending}
          />
        ))}
      </ul>

      {editingAsset && (
        <EditChat
          asset={editingAsset}
          isSaving={isPending}
          onSave={(patch) => {
            startTransition(async () => {
              const result = await updateAsset(editingAsset.id, patch);
              if (result.ok) {
                setEditingId(null);
                refresh();
              } else {
                toast.error(result.error);
              }
            });
          }}
          onDelete={() => {
            startTransition(async () => {
              const err = await deleteAsset(editingAsset.id);
              if (err) {
                toast.error(err);
              } else {
                setEditingId(null);
                refresh();
              }
            });
          }}
          onClose={() => setEditingId(null)}
        />
      )}
    </>
  );
}

function ViewRow({
  asset: a,
  totalValue,
  fmt,
  onEdit,
  isPending,
}: {
  asset: Asset;
  totalValue: number;
  fmt: (n: number) => string;
  onEdit: () => void;
  isPending: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const type  = a.type as AssetType;
  const color = TYPE_COLORS[type] ?? TYPE_COLORS.other;
  const total = a.quantity * (a.current_price ?? 0);
  const totalCost = a.quantity * a.cost_basis;
  const gainLoss = total - totalCost;
  const gainPct  = totalCost > 0 ? (gainLoss / totalCost) * 100 : null;
  const gainColor = gainLoss >= 0 ? "#22c55e" : "#ef4444";
  const portfolioPct = totalValue > 0 ? (total / totalValue) * 100 : 0;

  return (
    <li
      className="cursor-pointer rounded-xl bg-[var(--color-surface-800)] transition hover:bg-[var(--color-surface-700)]"
      onClick={() => setExpanded((v) => !v)}
    >
      {/* Summary row */}
      <div className="flex items-center gap-2 sm:gap-4 px-4 sm:px-5 py-3">
        <span
          className="shrink-0 rounded px-2 py-0.5 text-xs font-semibold uppercase"
          style={{ backgroundColor: `${color}22`, color }}
        >
          {type}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{a.name}</p>
          {a.ticker && <p className="text-xs text-slate-500">{a.ticker}</p>}
        </div>
        <div className="text-right tabular-nums text-sm">
          <p className="text-slate-200">{fmt(total)}</p>
          <p className="text-xs text-slate-500">
            {a.quantity.toLocaleString()} × {fmt(a.current_price)}
          </p>
        </div>
        <span className="shrink-0 text-slate-600 text-xs">{expanded ? "▲" : "▼"}</span>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div
          className="border-t border-[var(--color-surface-600)] mx-4 sm:mx-5 pb-4 pt-3 grid grid-cols-2 gap-y-2 gap-x-3 sm:gap-x-6 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          <DetailRow label="Cost basis" value={`${fmt(a.cost_basis)}/unit`} />
          <DetailRow label="Total cost" value={fmt(totalCost)} />
          <DetailRow
            label="Gain / Loss"
            value={`${gainLoss >= 0 ? "+" : ""}${fmt(gainLoss)}${gainPct !== null ? ` (${gainLoss >= 0 ? "+" : ""}${gainPct.toFixed(1)}%)` : ""}`}
            color={a.cost_basis > 0 ? gainColor : undefined}
          />
          <DetailRow label="Currency" value={a.currency} />

          {/* Portfolio weight */}
          <div className="col-span-2 mt-1">
            <div className="flex items-center justify-between mb-1">
              <p className="text-slate-500">Portfolio weight</p>
              <p className="font-medium tabular-nums text-white">{portfolioPct.toFixed(1)}%</p>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-600)]">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.min(portfolioPct, 100)}%`, background: color }}
              />
            </div>
          </div>

          {/* Notes */}
          {a.notes && (
            <div className="col-span-2 mt-1">
              <p className="text-slate-500 mb-0.5">Notes</p>
              <p className="text-slate-300">{a.notes}</p>
            </div>
          )}

          <div className="col-span-2 mt-1">
            <button
              onClick={onEdit}
              disabled={isPending}
              className="rounded-lg bg-[var(--color-surface-600)] px-4 py-1.5 text-xs text-slate-300 transition hover:bg-[var(--color-surface-500)] hover:text-white disabled:opacity-40"
            >
              Edit with AI
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function DetailRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <p className="text-slate-500">{label}</p>
      <p className="font-medium tabular-nums text-white mt-0.5" style={color ? { color } : undefined}>{value}</p>
    </div>
  );
}
