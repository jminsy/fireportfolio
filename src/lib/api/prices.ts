import type { AssetType } from "@/types/portfolio";

// CoinGecko ticker → coin ID mapping
const CRYPTO_ID_MAP: Record<string, string> = {
  BTC:   "bitcoin",
  ETH:   "ethereum",
  SOL:   "solana",
  ADA:   "cardano",
  DOT:   "polkadot",
  AVAX:  "avalanche-2",
  MATIC: "matic-network",
  LINK:  "chainlink",
  UNI:   "uniswap",
  LTC:   "litecoin",
  XRP:   "ripple",
  DOGE:  "dogecoin",
  SHIB:  "shiba-inu",
  ATOM:  "cosmos",
  NEAR:  "near",
  ALGO:  "algorand",
  XLM:   "stellar",
  VET:   "vechain",
  TRX:   "tron",
  BNB:   "binancecoin",
  TON:   "the-open-network",
};

// USD stocks/ETFs via Finnhub
export async function fetchStockPrice(ticker: string): Promise<number | null> {
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return null;

  const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(ticker)}&token=${apiKey}`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json() as { c?: number };
    return json.c && json.c > 0 ? json.c : null;
  } catch {
    return null;
  }
}

// CAD stocks/ETFs via Alpha Vantage — TSX uses .TRT suffix (e.g. VFV → VFV.TRT)
// Sequential only — free tier is 1 req/sec, 25/day
export async function fetchTSXPrice(ticker: string): Promise<number | null> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;
  if (!apiKey) return null;

  const symbol = ticker.includes(".") ? ticker : `${ticker}.TRT`;
  const url =
    `https://www.alphavantage.co/query?function=GLOBAL_QUOTE` +
    `&symbol=${encodeURIComponent(symbol)}&apikey=${apiKey}`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json() as { "Global Quote"?: { "05. price"?: string } };
    const price = json["Global Quote"]?.["05. price"];
    return price ? parseFloat(price) : null;
  } catch {
    return null;
  }
}

// Batch crypto fetch — one CoinGecko call for all tickers
export async function fetchCryptoPrices(
  tickers: string[],
): Promise<Map<string, number>> {
  const prices = new Map<string, number>();
  if (tickers.length === 0) return prices;

  const entries = tickers
    .map(t => ({ ticker: t.toUpperCase(), id: CRYPTO_ID_MAP[t.toUpperCase()] }))
    .filter(x => x.id);

  if (entries.length === 0) return prices;

  const ids = entries.map(x => x.id).join(",");
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return prices;
    const json = await res.json() as Record<string, { usd?: number }>;
    for (const { ticker, id } of entries) {
      const price = json[id]?.usd;
      if (price !== undefined) prices.set(ticker, price);
    }
  } catch {
    // return empty map on error
  }

  return prices;
}

// Used by server action for on-demand single-asset price (fallback)
export async function fetchPriceForAsset(
  ticker: string,
  type: AssetType,
): Promise<number | null> {
  if (type === "crypto") {
    const prices = await fetchCryptoPrices([ticker]);
    return prices.get(ticker.toUpperCase()) ?? null;
  }
  if (type === "stock" || type === "etf") return fetchStockPrice(ticker);
  return null;
}
