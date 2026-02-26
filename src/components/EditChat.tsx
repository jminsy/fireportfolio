"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { chatEditAsset } from "@/app/actions/assets";
import type { Tables, TablesUpdate } from "@/lib/supabase/database.types";

type Asset = Tables<"assets">;
type Patch = Partial<TablesUpdate<"assets">>;
type Message = { role: "user" | "assistant"; content: string };

export default function EditChat({
  asset,
  isSaving,
  onSave,
  onDelete,
  onClose,
}: {
  asset: Asset;
  isSaving: boolean;
  onSave: (patch: Patch) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [patch, setPatch] = useState<Patch | null>(null);
  const [deleteRequested, setDeleteRequested] = useState(false);
  const [initError, setInitError] = useState(false);
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function fetchOpening() {
    setInitError(false);
    startTransition(async () => {
      try {
        const result = await chatEditAsset(asset, []);
        const reply = result.reply || "Hello! What would you like to change?";
        setMessages([{ role: "assistant", content: reply }]);
        if (result.patch) setPatch(result.patch);
      } catch {
        setInitError(true);
      }
    });
  }

  // Fetch opening message on mount
  useEffect(() => {
    fetchOpening();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    if (!isPending) inputRef.current?.focus();
  }, [messages, isPending]);

  function handleSend() {
    if (!input.trim() || isPending) return;
    const userMsg: Message = { role: "user", content: input.trim() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setPatch(null);
    startTransition(async () => {
      const result = await chatEditAsset(asset, next);
      if (result.deleteRequested) {
        setDeleteRequested(true);
      } else {
        setMessages((prev) => [...prev, { role: "assistant", content: result.reply }]);
        if (result.patch) setPatch(result.patch);
      }
    });
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/60" onClick={onClose} />

      {/* Slide-in panel */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-full sm:w-[420px] flex-col border-l border-[var(--color-surface-700)] bg-[var(--color-surface-900)]">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-[var(--color-surface-700)] px-5 py-4">
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-semibold text-white">{asset.name}</p>
            <p className="text-xs text-slate-500">{asset.ticker ?? asset.type}</p>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg px-2 py-1 text-slate-500 transition hover:bg-[var(--color-surface-700)] hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {messages.length === 0 && isPending && (
            <div className="text-xs text-slate-500 animate-pulse">Thinking...</div>
          )}
          {initError && (
            <div className="rounded-xl bg-[var(--color-surface-700)] px-4 py-3 text-sm text-slate-300">
              <p className="mb-2">Couldn&apos;t connect. Check your connection and try again.</p>
              <button
                onClick={fetchOpening}
                className="text-xs font-semibold text-[var(--color-accent)] hover:underline"
              >
                Retry
              </button>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-[var(--color-accent)] text-black"
                    : "bg-[var(--color-surface-700)] text-slate-200"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {isPending && messages.length > 0 && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-[var(--color-surface-700)] px-4 py-2.5 text-sm text-slate-400 animate-pulse">
                ...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Delete confirm */}
        {deleteRequested && (
          <div className="border-t border-[var(--color-surface-700)] bg-[var(--color-surface-800)] px-5 py-4">
            <p className="mb-3 text-sm text-slate-300">Remove <span className="font-semibold text-white">{asset.name}</span> from your portfolio?</p>
            <div className="flex gap-2">
              <button
                onClick={onDelete}
                disabled={isSaving}
                className="flex-1 rounded-lg bg-red-500 py-2 text-xs font-semibold text-white transition hover:bg-red-400 disabled:opacity-40"
              >
                {isSaving ? "Deleting..." : "Delete"}
              </button>
              <button
                onClick={() => setDeleteRequested(false)}
                className="flex-1 rounded-lg bg-[var(--color-surface-600)] py-2 text-xs text-slate-300 transition hover:bg-[var(--color-surface-500)]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Patch preview */}
        {patch && !deleteRequested && (
          <div className="border-t border-[var(--color-surface-700)] bg-[var(--color-surface-800)] px-5 py-4">
            <p className="mb-2 text-[10px] uppercase tracking-widest text-slate-500">Proposed changes</p>
            <div className="mb-3 space-y-1">
              {Object.entries(patch).map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs">
                  <span className="text-slate-400">{k.replace(/_/g, " ")}</span>
                  <span className="font-medium tabular-nums text-white">{String(v)}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => onSave(patch)}
              disabled={isSaving}
              className="w-full rounded-lg bg-[var(--color-accent)] py-2 text-xs font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
            >
              {isSaving ? "Saving..." : "Apply changes"}
            </button>
          </div>
        )}

        {/* Input */}
        <div className="flex gap-2 border-t border-[var(--color-surface-700)] px-4 py-3">
          <input
            ref={inputRef}
            className="flex-1 rounded-lg border border-[var(--color-surface-600)] bg-[var(--color-surface-800)] px-3 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-[var(--color-accent)] disabled:opacity-40"
            placeholder="What would you like to change?"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            disabled={isPending}
          />
          <button
            onClick={handleSend}
            disabled={isPending || !input.trim()}
            className="rounded-lg bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </div>
    </>
  );
}
