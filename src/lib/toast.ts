export type ToastItem = { id: number; type: "error" | "success"; message: string };
type Listener = (toasts: ToastItem[]) => void;

let items: ToastItem[] = [];
let nextId = 0;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((l) => l([...items]));
}

function add(type: "error" | "success", message: string) {
  const id = nextId++;
  items = [...items, { id, type, message }];
  notify();
  setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    notify();
  }, 4000);
}

function relayError(message: string) {
  if (process.env.NODE_ENV === "production") return;
  // Fire-and-forget — never throws, never blocks the UI
  fetch("/api/dev/log-error", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source: "toast", message }),
  }).catch(() => undefined);
}

export const toast = {
  error: (msg: string) => { relayError(msg); add("error", msg); },
  success: (msg: string) => add("success", msg),
  subscribe: (fn: Listener) => {
    listeners.add(fn);
    fn([...items]);
    return () => listeners.delete(fn);
  },
};
