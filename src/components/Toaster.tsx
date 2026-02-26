"use client";

import { useEffect, useState } from "react";
import { toast, type ToastItem } from "@/lib/toast";

export default function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const unsubscribe = toast.subscribe(setItems);
    return () => { unsubscribe(); };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      {items.map((t) => (
        <div
          key={t.id}
          className={`rounded-lg px-4 py-3 text-sm font-medium shadow-xl ${
            t.type === "error"
              ? "bg-red-500 text-white"
              : "bg-[var(--color-accent)] text-black"
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
