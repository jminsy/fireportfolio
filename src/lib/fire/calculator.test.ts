import { describe, it, expect } from "vitest";
import {
  fireNumber,
  fireNumberByType,
  allFireNumbers,
  coastFireNumber,
  yearsToFire,
  projectionSeries,
  fireProgress,
} from "./calculator";
import type { FireProfile } from "@/types/portfolio";

// ─── Test Fixtures ─────────────────────────────────────────

const baseProfile: FireProfile = {
  id: "test-1",
  user_id: "user-1",
  current_age: 30,
  target_retirement_age: 45,
  annual_income: 120_000,
  monthly_expenses: 4_000,
  withdrawal_rate: 0.04,
  expected_return: 0.07,
  inflation_rate: 0.03,
  fire_type: "regular",
  lean_multiplier: 0.6,
  fat_multiplier: 1.5,
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
};

// ─── fireNumber ────────────────────────────────────────────

describe("fireNumber", () => {
  it("calculates 25x expenses at 4% withdrawal rate", () => {
    expect(fireNumber(48_000, 0.04)).toBe(1_200_000);
  });

  it("calculates 28.57x at 3.5% rate", () => {
    expect(fireNumber(48_000, 0.035)).toBeCloseTo(1_371_428.57, 0);
  });

  it("returns Infinity for zero withdrawal rate", () => {
    expect(fireNumber(48_000, 0)).toBe(Infinity);
  });

  it("returns Infinity for negative withdrawal rate", () => {
    expect(fireNumber(48_000, -0.01)).toBe(Infinity);
  });

  it("handles zero expenses", () => {
    expect(fireNumber(0, 0.04)).toBe(0);
  });
});

// ─── fireNumberByType ──────────────────────────────────────

describe("fireNumberByType", () => {
  it("lean = 60% of regular by default", () => {
    const regular = fireNumber(48_000, 0.04);
    const lean = fireNumberByType(48_000, 0.04, "lean");
    expect(lean).toBe(regular * 0.6);
  });

  it("fat = 150% of regular by default", () => {
    const regular = fireNumber(48_000, 0.04);
    const fat = fireNumberByType(48_000, 0.04, "fat");
    expect(fat).toBe(regular * 1.5);
  });

  it("regular = same as fireNumber", () => {
    expect(fireNumberByType(48_000, 0.04, "regular")).toBe(fireNumber(48_000, 0.04));
  });

  it("respects custom multipliers", () => {
    const lean = fireNumberByType(48_000, 0.04, "lean", 0.5);
    expect(lean).toBe(600_000); // 48k * 0.5 / 0.04
  });
});

// ─── coastFireNumber ───────────────────────────────────────

describe("coastFireNumber", () => {
  it("discounts FIRE number by compound growth", () => {
    // $1.2M / (1.07)^15 ≈ $434,935
    const coast = coastFireNumber(1_200_000, 0.07, 15);
    expect(coast).toBeCloseTo(434_935, -2); // within $100
  });

  it("returns full FIRE number if 0 years", () => {
    expect(coastFireNumber(1_200_000, 0.07, 0)).toBe(1_200_000);
  });

  it("returns full FIRE number if negative years", () => {
    expect(coastFireNumber(1_200_000, 0.07, -5)).toBe(1_200_000);
  });

  it("handles zero return rate", () => {
    expect(coastFireNumber(1_200_000, 0, 15)).toBe(1_200_000);
  });
});

// ─── yearsToFire ───────────────────────────────────────────

describe("yearsToFire", () => {
  it("returns 0 if already at FIRE number", () => {
    expect(yearsToFire(1_200_000, 50_000, 1_200_000, 0.07)).toBe(0);
  });

  it("returns 0 if above FIRE number", () => {
    expect(yearsToFire(1_500_000, 50_000, 1_200_000, 0.07)).toBe(0);
  });

  it("calculates reasonable years for typical scenario", () => {
    // $200k saved, $50k/yr savings, $1.2M target, 7% return
    const years = yearsToFire(200_000, 50_000, 1_200_000, 0.07);
    expect(years).not.toBeNull();
    expect(years).toBeGreaterThan(5);
    expect(years).toBeLessThan(20);
  });

  it("returns null if no savings and no returns", () => {
    expect(yearsToFire(100_000, 0, 1_200_000, 0)).toBeNull();
  });

  it("returns null for negative savings with no growth", () => {
    expect(yearsToFire(100_000, -10_000, 1_200_000, 0)).toBeNull();
  });

  it("handles growth-only path (no savings)", () => {
    // $500k at 7% → reaches $1.2M via compound growth alone
    const years = yearsToFire(500_000, 0, 1_200_000, 0.07);
    expect(years).not.toBeNull();
    expect(years).toBeGreaterThan(10);
    expect(years).toBeLessThan(20);
  });
});

// ─── allFireNumbers ────────────────────────────────────────

describe("allFireNumbers", () => {
  it("returns all four FIRE variants", () => {
    const numbers = allFireNumbers(baseProfile);
    expect(numbers.lean).toBeLessThan(numbers.regular);
    expect(numbers.regular).toBeLessThan(numbers.fat);
    expect(numbers.coast).toBeLessThan(numbers.regular);
  });

  it("regular = annual expenses / withdrawal rate", () => {
    const numbers = allFireNumbers(baseProfile);
    expect(numbers.regular).toBe(48_000 / 0.04); // $1.2M
  });

  it("lean = 60% of regular", () => {
    const numbers = allFireNumbers(baseProfile);
    expect(numbers.lean).toBe(numbers.regular * 0.6);
  });

  it("fat = 150% of regular", () => {
    const numbers = allFireNumbers(baseProfile);
    expect(numbers.fat).toBe(numbers.regular * 1.5);
  });
});

// ─── projectionSeries ──────────────────────────────────────

describe("projectionSeries", () => {
  it("returns correct number of points", () => {
    const series = projectionSeries(30, 200_000, 50_000, 48_000, 0.04, 0.07, 0.03, 20);
    expect(series).toHaveLength(21); // 0 to 20 inclusive
  });

  it("first point matches current state", () => {
    const series = projectionSeries(30, 200_000, 50_000, 48_000, 0.04, 0.07, 0.03);
    expect(series[0].age).toBe(30);
    expect(series[0].netWorth).toBe(200_000);
  });

  it("net worth grows over time", () => {
    const series = projectionSeries(30, 200_000, 50_000, 48_000, 0.04, 0.07, 0.03);
    expect(series[10].netWorth).toBeGreaterThan(series[0].netWorth);
    expect(series[20].netWorth).toBeGreaterThan(series[10].netWorth);
  });

  it("FIRE number grows with inflation", () => {
    const series = projectionSeries(30, 200_000, 50_000, 48_000, 0.04, 0.07, 0.03);
    expect(series[10].fireNumber).toBeGreaterThan(series[0].fireNumber);
  });

  it("ages increment correctly", () => {
    const series = projectionSeries(30, 200_000, 50_000, 48_000, 0.04, 0.07, 0.03, 5);
    expect(series.map((p) => p.age)).toEqual([30, 31, 32, 33, 34, 35]);
  });
});

// ─── fireProgress ──────────────────────────────────────────

describe("fireProgress", () => {
  it("calculates correct percentage", () => {
    const progress = fireProgress(baseProfile, 600_000);
    expect(progress.fireNumber).toBe(1_200_000);
    expect(progress.percentage).toBe(50);
  });

  it("caps percentage at 100", () => {
    const progress = fireProgress(baseProfile, 2_000_000);
    expect(progress.percentage).toBe(100);
  });

  it("detects coast FIRE status", () => {
    // Coast FIRE for $1.2M target at 7% over 15 years ≈ $435k
    const coasted = fireProgress(baseProfile, 500_000);
    expect(coasted.isCoastFire).toBe(true);

    const notCoasted = fireProgress(baseProfile, 100_000);
    expect(notCoasted.isCoastFire).toBe(false);
  });

  it("returns zero monthly gap when on track", () => {
    // High net worth + high savings = on track
    const progress = fireProgress(baseProfile, 800_000);
    expect(progress.monthlyGap).toBe(0);
  });

  it("calculates monthly gap when behind", () => {
    const behindProfile: FireProfile = {
      ...baseProfile,
      annual_income: 60_000, // low income
      monthly_expenses: 4_000, // $48k expenses, only $12k savings/yr
    };
    const progress = fireProgress(behindProfile, 50_000);
    expect(progress.monthlyGap).toBeGreaterThan(0);
  });

  it("returns years to FIRE", () => {
    const progress = fireProgress(baseProfile, 200_000);
    expect(progress.yearsToFire).not.toBeNull();
    expect(progress.yearsToFire!).toBeGreaterThan(0);
  });
});
