import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

// Dev-only — not compiled into production builds
export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const entry = JSON.stringify({
    ts: new Date().toISOString(),
    ...body,
  });

  const logPath = path.join(process.cwd(), ".next", "runtime-errors.log");
  fs.appendFileSync(logPath, entry + "\n", "utf8");

  return NextResponse.json({ ok: true });
}
