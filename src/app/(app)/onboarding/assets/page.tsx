"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { parseAssetsWithAI, saveAssetsToPortfolio, type ParsedAsset } from "@/app/actions/assets";
import { TYPE_COLORS } from "@/lib/config/asset-colors";
import type { AssetType } from "@/types/portfolio";

type State = "idle" | "parsing" | "preview" | "saving" | "error";

const PLACEHOLDER = `Examples:
• 100 shares of VTI at $220 average cost
• 0.5 BTC
• $50,000 in a savings account (CAD)
• 200 AAPL at $150, 50 GOOGL`;

export default function AssetsPage() {
  const router = useRouter();
  const [state, setState] = useState<State>("idle");
  const [text, setText] = useState("");
  const [assets, setAssets] = useState<ParsedAsset[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [, startTransition] = useTransition();

  function handleSkip() {
    router.push("/dashboard");
  }

  function handleParse() {
    if (!text.trim()) return;
    setState("parsing");
    startTransition(async () => {
      const result = await parseAssetsWithAI(text);
      if ("error" in result) {
        setErrorMsg(result.error);
        setState("error");
      } else if (result.assets.length === 0) {
        setErrorMsg("No assets detected. Try being more specific (e.g. '100 VTI', '0.5 BTC').");
        setState("error");
      } else {
        setAssets(result.assets);
        setState("preview");
      }
    });
  }

  function handleSave() {
    setState("saving");
    startTransition(async () => {
      const result = await saveAssetsToPortfolio(assets);
      if (result?.error) {
        setErrorMsg(result.error);
        setState("error");
      } else {
        router.push("/dashboard");
      }
    });
  }

  function handleRetry() {
    setState("idle");
    setErrorMsg("");
  }

  const isSpinning = state === "parsing" || state === "saving";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <span className="text-slate-400">Step 1</span>
          <span>/</span>
          <span className="font-medium text-white">Step 2</span>
        </div>
        <h1 className="mb-2 text-2xl sm:text-3xl font-bold text-white">Add Your Assets</h1>
        <p className="mb-8 text-slate-400">
          Describe your portfolio in plain language and Claude will parse it for you.
        </p>

        {/* Idle / Parse input */}
        {(state === "idle" || state === "parsing") && (
          <div className="space-y-4">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={PLACEHOLDER}
              rows={7}
              disabled={isSpinning}
              className="w-full resize-none rounded-lg border border-[var(--color-surface-600)] bg-[var(--color-surface-900)] px-4 py-3 text-sm text-white placeholder-slate-600 outline-none focus:border-[var(--color-accent)] disabled:opacity-50"
            />
            <div className="flex gap-3">
              <button
                onClick={handleParse}
                disabled={!text.trim() || isSpinning}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] py-3 font-semibold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {state === "parsing" ? (
                  <>
                    <Spinner />
                    Parsing...
                  </>
                ) : (
                  "Parse with AI"
                )}
              </button>
              <button
                onClick={handleSkip}
                disabled={isSpinning}
                className="rounded-lg border border-[var(--color-surface-600)] px-5 py-3 text-sm text-slate-400 transition hover:text-white disabled:opacity-50"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {/* Preview */}
        {state === "preview" && (
          <div className="space-y-4">
            <p className="text-sm text-slate-400">
              {assets.length} asset{assets.length !== 1 ? "s" : ""} detected
            </p>
            <ul className="space-y-2">
              {assets.map((a, i) => (
                <AssetCard key={i} asset={a} />
              ))}
            </ul>
            <div className="flex gap-3 pt-2">
              <button
                onClick={handleSave}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] py-3 font-semibold text-black transition hover:brightness-110"
              >
                Add to Portfolio
              </button>
              <button
                onClick={() => setState("idle")}
                className="rounded-lg border border-[var(--color-surface-600)] px-5 py-3 text-sm text-slate-400 transition hover:text-white"
              >
                Re-enter
              </button>
            </div>
          </div>
        )}

        {/* Saving */}
        {state === "saving" && (
          <div className="flex items-center justify-center gap-3 py-12 text-slate-400">
            <Spinner />
            Saving assets...
          </div>
        )}

        {/* Error */}
        {state === "error" && (
          <div className="space-y-4">
            <div className="rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {errorMsg}
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleRetry}
                className="flex-1 rounded-lg bg-[var(--color-accent)] py-3 font-semibold text-black transition hover:brightness-110"
              >
                Try Again
              </button>
              <button
                onClick={handleSkip}
                className="rounded-lg border border-[var(--color-surface-600)] px-5 py-3 text-sm text-slate-400 transition hover:text-white"
              >
                Skip
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function AssetCard({ asset }: { asset: ParsedAsset }) {
  const color = TYPE_COLORS[asset.type];
  return (
    <li className="flex items-center gap-4 rounded-lg border border-[var(--color-surface-600)] bg-[var(--color-surface-900)] px-4 py-3">
      <span
        className="shrink-0 rounded px-2 py-0.5 text-xs font-semibold uppercase"
        style={{ backgroundColor: `${color}22`, color }}
      >
        {asset.type}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{asset.name}</p>
        {asset.ticker && (
          <p className="text-xs text-slate-500">{asset.ticker}</p>
        )}
      </div>
      <div className="text-right text-sm tabular-nums text-slate-300">
        <p>{asset.quantity.toLocaleString()}</p>
        <p className="text-xs text-slate-500">{asset.currency}</p>
      </div>
    </li>
  );
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
