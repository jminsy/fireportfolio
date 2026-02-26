"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { refreshPortfolioPrices } from "@/app/actions/prices";

export default function RefreshPricesButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<string | null>(null);

  function handleRefresh() {
    startTransition(async () => {
      const result = await refreshPortfolioPrices();
      if (result.error) {
        setStatus(`Error: ${result.error}`);
      } else {
        setStatus(
          `Updated ${result.updated} · Skipped ${result.skipped}` +
            (result.failed > 0 ? ` · Failed ${result.failed}` : "")
        );
        if (result.updated > 0) router.refresh();
      }
      setTimeout(() => setStatus(null), 5000);
    });
  }

  return (
    <div className="flex items-center gap-3">
      {status && <p className="text-xs text-slate-500 tabular-nums">{status}</p>}
      <button
        onClick={handleRefresh}
        disabled={isPending}
        className="rounded-lg border border-[var(--color-surface-600)] px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-400 disabled:opacity-40"
      >
        {isPending ? "Refreshing..." : "Refresh Prices"}
      </button>
    </div>
  );
}
