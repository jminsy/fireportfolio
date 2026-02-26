import fs from "fs";
import path from "path";
import { isRedirectError } from "next/dist/client/components/redirect-error";

function appendErrorLog(entry: object) {
  try {
    const logPath = path.join(process.cwd(), ".next", "runtime-errors.log");
    fs.appendFileSync(logPath, JSON.stringify(entry) + "\n", "utf8");
  } catch {
    // never crash the action over a logging failure
  }
}

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function createAction<TArgs extends unknown[], TReturn>(
  name: string,
  fn: (...args: TArgs) => Promise<TReturn>,
): (...args: TArgs) => Promise<ActionResult<TReturn>> {
  return async (...args: TArgs): Promise<ActionResult<TReturn>> => {
    if (process.env.NODE_ENV !== "production") {
      console.log(`→ [${name}]`, JSON.stringify(args));
    }
    try {
      const data = await fn(...args);
      return { ok: true, data };
    } catch (err) {
      if (isRedirectError(err)) throw err;
      const error = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      console.error(`✗ [${name}]`, error);
      if (process.env.NODE_ENV !== "production") {
        appendErrorLog({ ts: new Date().toISOString(), source: "action", name, error, stack });
      }
      return { ok: false, error };
    }
  };
}
