import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { fetchStockPrice, fetchTSXPrice, fetchCryptoPrices } from "@/lib/api/prices";
import { captureSnapshot } from "@/lib/supabase/snapshots";
import { API_RATE_LIMIT_DELAY_MS } from "@/lib/config/api";
import type { AssetType } from "@/types/portfolio";

export const runtime = "nodejs";
// Vercel Pro cron supports up to 300s; Hobby is capped at 10s (limits to ~8 stocks)
export const maxDuration = 300;

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  // Require secret; enforce minimum length in production to prevent weak values
  if (!secret) return false;
  if (process.env.NODE_ENV === "production" && secret.length < 32) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();

  // Collect all unique tickers across all portfolios
  const { data: assets, error } = await supabase
    .from("assets")
    .select("ticker, type, currency")
    .not("ticker", "is", null);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!assets || assets.length === 0) {
    return NextResponse.json({ updated: 0, message: "No tickers found." });
  }

  // Deduplicate tickers, preserve type + currency
  const tickerMap = new Map<string, { type: AssetType; currency: string }>();
  for (const a of assets) {
    if (a.ticker && !tickerMap.has(a.ticker)) {
      tickerMap.set(a.ticker, { type: a.type as AssetType, currency: a.currency });
    }
  }

  const cryptoTickers: string[] = [];
  const cadTickers: string[] = [];
  const usdTickers: string[] = [];

  for (const [ticker, { type, currency }] of tickerMap) {
    if (type === "crypto") cryptoTickers.push(ticker);
    else if (type === "stock" || type === "etf") {
      if (currency === "CAD") cadTickers.push(ticker);
      else usdTickers.push(ticker);
    }
  }

  const rows: Array<{ ticker: string; price: number; source: string }> = [];

  // Crypto: one batched CoinGecko call
  if (cryptoTickers.length > 0) {
    const cryptoPrices = await fetchCryptoPrices(cryptoTickers);
    for (const [ticker, price] of cryptoPrices) {
      rows.push({ ticker, price, source: "coingecko" });
    }
  }

  // CAD stocks/ETFs: sequential Alpha Vantage (1 req/sec, 25/day limit)
  for (const ticker of cadTickers) {
    const price = await fetchTSXPrice(ticker);
    if (price !== null) {
      rows.push({ ticker, price, source: "alpha_vantage" });
    }
    await new Promise(r => setTimeout(r, API_RATE_LIMIT_DELAY_MS));
  }

  // USD stocks/ETFs: sequential Finnhub (60/min limit)
  for (const ticker of usdTickers) {
    const price = await fetchStockPrice(ticker);
    if (price !== null) {
      rows.push({ ticker, price, source: "finnhub" });
    }
    await new Promise(r => setTimeout(r, API_RATE_LIMIT_DELAY_MS));
  }

  if (rows.length > 0) {
    const { error: upsertError } = await supabase
      .from("price_cache")
      .upsert(
        rows.map(r => ({ ...r, fetched_at: new Date().toISOString() })),
        { onConflict: "ticker" },
      );

    if (upsertError) {
      return NextResponse.json({ error: upsertError.message }, { status: 500 });
    }
  }

  // Build price override map for snapshot capture
  const priceOverrides = new Map(rows.map(r => [r.ticker, r.price]));

  // Capture daily snapshots for all portfolios
  const { data: portfolios } = await supabase.from("portfolios").select("id");
  let snapshotsInserted = 0;
  if (portfolios) {
    for (const p of portfolios) {
      const result = await captureSnapshot(p.id, supabase, priceOverrides);
      if (result.inserted) snapshotsInserted++;
    }
  }

  const totalTickers = cryptoTickers.length + cadTickers.length + usdTickers.length;
  return NextResponse.json({
    updated: rows.length,
    crypto: cryptoTickers.length,
    cad: cadTickers.length,
    usd: usdTickers.length,
    failed: totalTickers - rows.length,
    snapshots: snapshotsInserted,
  });
}
