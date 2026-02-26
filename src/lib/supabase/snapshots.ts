import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

/**
 * Captures a portfolio snapshot (total value + breakdown by asset type).
 * Deduplicates: skips if a snapshot already exists for today (UTC).
 *
 * @param priceOverrides - ticker → price map. When provided (cron path),
 *   overrides asset.current_price so snapshots use fresh API prices even
 *   before asset rows are synced.
 */
export async function captureSnapshot(
  portfolioId: string,
  supabase: Client,
  priceOverrides?: Map<string, number>,
): Promise<{ inserted: boolean; reason?: string }> {
  // Daily dedup: one snapshot per portfolio per UTC day
  const today = new Date().toISOString().slice(0, 10);
  const { data: existing } = await supabase
    .from("snapshots")
    .select("id")
    .eq("portfolio_id", portfolioId)
    .gte("captured_at", `${today}T00:00:00.000Z`)
    .limit(1)
    .maybeSingle();

  if (existing) {
    return { inserted: false, reason: "already captured today" };
  }

  const { data: assets } = await supabase
    .from("assets")
    .select("type, quantity, current_price, ticker")
    .eq("portfolio_id", portfolioId);

  if (!assets || assets.length === 0) {
    return { inserted: false, reason: "no assets" };
  }

  const assetBreakdown: Record<string, number> = {};
  let totalValue = 0;

  for (const asset of assets) {
    const price =
      (asset.ticker ? priceOverrides?.get(asset.ticker) : undefined) ??
      asset.current_price ??
      0;
    const value = asset.quantity * price;
    totalValue += value;
    assetBreakdown[asset.type] = (assetBreakdown[asset.type] ?? 0) + value;
  }

  if (totalValue === 0) {
    return { inserted: false, reason: "zero value" };
  }

  const { error } = await supabase.from("snapshots").insert({
    portfolio_id: portfolioId,
    total_value: totalValue,
    asset_breakdown: assetBreakdown,
  });

  if (error) {
    return { inserted: false, reason: error.message };
  }

  return { inserted: true };
}
