// Asset types supported by the platform
export type AssetType = "stock" | "etf" | "crypto" | "cash" | "bond" | "real_estate" | "other";

// FIRE calculation variants
export type FireType = "lean" | "regular" | "fat" | "coast" | "barista";

// Currency codes (ISO 4217)
export type Currency = "USD" | "CAD" | "EUR" | "GBP";

// ─── Core Domain ───────────────────────────────────────────

export interface Asset {
  id: string;
  portfolio_id: string;
  type: AssetType;
  name: string;
  ticker: string | null; // null for cash, real estate, etc.
  quantity: number;
  cost_basis: number; // total cost basis in portfolio currency
  current_price: number | null; // null until first price fetch
  currency: Currency;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Portfolio {
  id: string;
  user_id: string;
  name: string;
  currency: Currency;
  created_at: string;
  updated_at: string;
}

export interface Snapshot {
  id: string;
  portfolio_id: string;
  total_value: number;
  asset_breakdown: Record<AssetType, number>; // value per asset type
  captured_at: string;
}

// ─── FIRE Planning ─────────────────────────────────────────

export interface FireProfile {
  id: string;
  user_id: string;
  current_age: number;
  target_retirement_age: number;
  annual_income: number;
  monthly_expenses: number;
  withdrawal_rate: number; // e.g. 0.04 for 4%
  expected_return: number; // e.g. 0.07 for 7% real return
  inflation_rate: number; // e.g. 0.03 for 3%
  fire_type: FireType;
  // Multipliers for lean/fat variants
  lean_multiplier: number; // e.g. 0.6
  fat_multiplier: number; // e.g. 1.5
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  completed: boolean;
  created_at: string;
  updated_at: string;
}

// ─── Computed / Display ────────────────────────────────────

export interface FireNumbers {
  lean: number;
  regular: number;
  fat: number;
  coast: number;
}

export interface FireProjectionPoint {
  age: number;
  year: number;
  netWorth: number;
  fireNumber: number; // inflation-adjusted FIRE number at that year
}

export interface FireProgress {
  currentNetWorth: number;
  fireNumber: number;
  percentage: number; // 0-100
  yearsToFire: number | null; // null if already FIRE'd or unreachable
  monthlyGap: number; // additional monthly savings needed (0 if on track)
  coastFireNumber: number;
  isCoastFire: boolean; // true if current net worth >= coast FIRE number
}

export interface PortfolioSummary {
  totalValue: number;
  totalCostBasis: number;
  totalGainLoss: number;
  totalGainLossPercent: number;
  allocationByType: Record<AssetType, number>;
  topHoldings: Array<{
    name: string;
    ticker: string | null;
    value: number;
    percentage: number;
  }>;
}

// ─── API Shapes ────────────────────────────────────────────

export interface PriceQuote {
  ticker: string;
  price: number;
  currency: Currency;
  source: "alpha_vantage" | "coingecko";
  fetched_at: string;
}

export interface SubscriptionTier {
  id: "free" | "premium";
  name: string;
  price_monthly: number;
  features: string[];
}
