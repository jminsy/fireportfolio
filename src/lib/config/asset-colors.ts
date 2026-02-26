import type { AssetType } from "@/types/portfolio";

export const TYPE_LABELS: Record<AssetType, string> = {
  stock:       "Stocks",
  etf:         "ETFs",
  crypto:      "Crypto",
  cash:        "Cash",
  bond:        "Bonds",
  real_estate: "Real Estate",
  other:       "Other",
};

export const TYPE_COLORS: Record<AssetType, string> = {
  stock:       "var(--color-fire-regular)",
  etf:         "var(--color-fire-lean)",
  crypto:      "var(--color-fire-fat)",
  cash:        "var(--color-fire-coast)",
  bond:        "#94a3b8",
  real_estate: "#f59e0b",
  other:       "#64748b",
};
