import { createClient } from "@/lib/supabase/server";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return Response.json({ error: "Dev only" }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Not authenticated" }, { status: 401 });

  const { data: portfolio } = await supabase
    .from("portfolios")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!portfolio) return Response.json({ error: "No portfolio found" }, { status: 404 });

  const results: Record<string, unknown> = {};

  // ── 1. Test assets (if none exist) ────────────────────────────────────────
  const { data: existing } = await supabase
    .from("assets")
    .select("id")
    .eq("portfolio_id", portfolio.id)
    .limit(1);

  if (!existing || existing.length === 0) {
    const { error: assetErr } = await supabase.from("assets").insert([
      { portfolio_id: portfolio.id, name: "Vanguard Total Market ETF", ticker: "VTI",  type: "etf",         quantity: 500,  current_price: 280,    cost_basis: 120000, currency: "USD" },
      { portfolio_id: portfolio.id, name: "Apple Inc.",                ticker: "AAPL", type: "stock",       quantity: 200,  current_price: 220,    cost_basis: 30000,  currency: "USD" },
      { portfolio_id: portfolio.id, name: "Vanguard Bond ETF",         ticker: "BND",  type: "bond",        quantity: 200,  current_price: 73,     cost_basis: 14000,  currency: "USD" },
      { portfolio_id: portfolio.id, name: "Bitcoin",                   ticker: "BTC",  type: "crypto",      quantity: 1.5,  current_price: 60000,  cost_basis: 45000,  currency: "USD" },
      { portfolio_id: portfolio.id, name: "Emergency Fund",            ticker: null,   type: "cash",        quantity: 1,    current_price: 25000,  cost_basis: 25000,  currency: "USD" },
    ]);
    results.assets = assetErr ? `error: ${assetErr.message}` : "inserted 5 test assets";
  } else {
    // Ensure existing assets have prices (fill nulls with test prices)
    const { data: nullPriceAssets } = await supabase
      .from("assets")
      .select("id, ticker, type")
      .eq("portfolio_id", portfolio.id)
      .is("current_price", null);

    if (nullPriceAssets && nullPriceAssets.length > 0) {
      const fallbackPrice: Record<string, number> = { stock: 100, etf: 150, crypto: 30000, bond: 50, cash: 1, real_estate: 500000, other: 100 };
      for (const a of nullPriceAssets) {
        await supabase.from("assets").update({ current_price: fallbackPrice[a.type] ?? 100 }).eq("id", a.id);
      }
      results.assets = `patched prices on ${nullPriceAssets.length} asset(s)`;
    } else {
      results.assets = "skipped (assets exist with prices)";
    }
  }

  // ── 2. Snapshots — 90 days of history ─────────────────────────────────────
  // Delete existing to allow clean re-seed
  await supabase.from("snapshots").delete().eq("portfolio_id", portfolio.id);

  const baseValue = 200_000;
  const endValue  = 300_000;
  const days = 90;
  const snapshotRows = Array.from({ length: days }, (_, i) => {
    const daysAgo = days - 1 - i;
    const date = new Date();
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - daysAgo);

    const progress = i / (days - 1);
    // Smooth growth curve with some noise
    const noise = (Math.sin(i * 0.7) * 4000) + (Math.cos(i * 1.3) * 2500);
    const value = Math.round(baseValue + progress * (endValue - baseValue) + noise);

    return {
      portfolio_id: portfolio.id,
      total_value: value,
      asset_breakdown: {
        etf:    Math.round(value * 0.47),
        stock:  Math.round(value * 0.15),
        crypto: Math.round(value * 0.30),
        bond:   Math.round(value * 0.04),
        cash:   Math.round(value * 0.04),
      },
      captured_at: date.toISOString(),
    };
  });

  const { error: snapErr } = await supabase.from("snapshots").insert(snapshotRows);
  results.snapshots = snapErr ? `error: ${snapErr.message}` : `inserted ${days} snapshots`;

  return Response.json({ ok: !snapErr, ...results });
}
