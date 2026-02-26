"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { captureSnapshot } from "@/lib/supabase/snapshots";

export type RefreshResult = {
  updated: number;
  skipped: number;
  failed: number;
  error?: string;
};

// Reads from price_cache (populated by /api/cron/refresh-prices) and
// syncs current_price on the user's assets. No external API calls.
export async function refreshPortfolioPrices(): Promise<RefreshResult> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: portfolio } = await supabase
    .from("portfolios")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (!portfolio) {
    return { updated: 0, skipped: 0, failed: 0, error: "No portfolio found." };
  }

  const { data: assets } = await supabase
    .from("assets")
    .select("id, ticker")
    .eq("portfolio_id", portfolio.id)
    .not("ticker", "is", null);

  if (!assets || assets.length === 0) {
    return { updated: 0, skipped: 0, failed: 0 };
  }

  const tickers = [...new Set(assets.map(a => a.ticker).filter(Boolean))] as string[];

  const { data: cached } = await supabase
    .from("price_cache")
    .select("ticker, price")
    .in("ticker", tickers);

  if (!cached || cached.length === 0) {
    return {
      updated: 0,
      skipped: assets.length,
      failed: 0,
      error: "Price cache is empty — cron hasn't run yet.",
    };
  }

  const priceMap = new Map(cached.map(c => [c.ticker, c.price]));

  let updated = 0, skipped = 0, failed = 0;

  for (const asset of assets) {
    if (!asset.ticker) { skipped++; continue; }
    const price = priceMap.get(asset.ticker);
    if (price === undefined) { skipped++; continue; }

    const { error } = await supabase
      .from("assets")
      .update({ current_price: price } as never)
      .eq("id", asset.id);

    if (error) { failed++; } else { updated++; }
  }

  // Capture snapshot after sync (no price overrides — current_price already updated)
  await captureSnapshot(portfolio.id, supabase);

  return { updated, skipped, failed };
}
