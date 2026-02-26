/**
 * FIRE Math Engine
 *
 * Pure functions, zero dependencies, client-safe.
 * All monetary values in the same currency (caller's responsibility).
 */

import type {
  FireNumbers,
  FireProfile,
  FireProgress,
  FireProjectionPoint,
} from "@/types/portfolio";

/** FIRE number = annual expenses / withdrawal rate */
export function fireNumber(annualExpenses: number, withdrawalRate: number): number {
  if (withdrawalRate <= 0) return Infinity;
  return annualExpenses / withdrawalRate;
}

/** FIRE number for a specific type (lean/regular/fat) */
export function fireNumberByType(
  annualExpenses: number,
  withdrawalRate: number,
  type: "lean" | "regular" | "fat",
  leanMultiplier: number = 0.6,
  fatMultiplier: number = 1.5,
): number {
  const multiplier =
    type === "lean" ? leanMultiplier : type === "fat" ? fatMultiplier : 1;
  return fireNumber(annualExpenses * multiplier, withdrawalRate);
}

/** All four FIRE numbers at once */
export function allFireNumbers(profile: FireProfile): FireNumbers {
  const annual = profile.monthly_expenses * 12;
  return {
    lean: fireNumberByType(annual, profile.withdrawal_rate, "lean", profile.lean_multiplier),
    regular: fireNumber(annual, profile.withdrawal_rate),
    fat: fireNumberByType(annual, profile.withdrawal_rate, "fat", profile.fat_multiplier),
    coast: coastFireNumber(
      fireNumber(annual, profile.withdrawal_rate),
      profile.expected_return,
      profile.target_retirement_age - profile.current_age,
    ),
  };
}

/**
 * Coast FIRE = the amount needed today such that compound growth
 * alone reaches the FIRE number by retirement, with no further contributions.
 *
 * Formula: FIRE_number / (1 + real_return)^years
 */
export function coastFireNumber(
  targetFireNumber: number,
  realReturn: number,
  yearsToRetirement: number,
): number {
  if (yearsToRetirement <= 0) return targetFireNumber;
  return targetFireNumber / Math.pow(1 + realReturn, yearsToRetirement);
}

/**
 * Years to FIRE via iterative projection.
 * Returns null if unreachable (savings rate too low / negative).
 */
export function yearsToFire(
  currentNetWorth: number,
  annualSavings: number,
  targetFireNumber: number,
  realReturn: number,
  maxYears: number = 100,
): number | null {
  if (currentNetWorth >= targetFireNumber) return 0;
  if (annualSavings <= 0 && realReturn <= 0) return null;

  let balance = currentNetWorth;
  for (let year = 1; year <= maxYears; year++) {
    balance = balance * (1 + realReturn) + annualSavings;
    if (balance >= targetFireNumber) return year;
  }
  return null; // unreachable within maxYears
}

/**
 * Generate year-by-year projection series for charting.
 * Returns one point per year from current age to target + buffer.
 */
export function projectionSeries(
  currentAge: number,
  currentNetWorth: number,
  annualSavings: number,
  annualExpenses: number,
  withdrawalRate: number,
  realReturn: number,
  inflationRate: number,
  yearsToProject: number = 40,
): FireProjectionPoint[] {
  const points: FireProjectionPoint[] = [];
  const currentYear = new Date().getFullYear();
  const baseFireNumber = fireNumber(annualExpenses, withdrawalRate);

  let balance = currentNetWorth;

  for (let i = 0; i <= yearsToProject; i++) {
    // FIRE number grows with inflation each year
    const inflatedFireNumber = baseFireNumber * Math.pow(1 + inflationRate, i);

    points.push({
      age: currentAge + i,
      year: currentYear + i,
      netWorth: Math.round(balance),
      fireNumber: Math.round(inflatedFireNumber),
    });

    balance = balance * (1 + realReturn) + annualSavings;
  }

  return points;
}

/** Comprehensive FIRE progress snapshot */
export function fireProgress(
  profile: FireProfile,
  currentNetWorth: number,
): FireProgress {
  const annualExpenses = profile.monthly_expenses * 12;
  const annualSavings = profile.annual_income - annualExpenses;
  const targetFire = fireNumber(annualExpenses, profile.withdrawal_rate);
  const yearsRemaining = profile.target_retirement_age - profile.current_age;

  const coastTarget = coastFireNumber(targetFire, profile.expected_return, yearsRemaining);
  const years = yearsToFire(
    currentNetWorth,
    annualSavings,
    targetFire,
    profile.expected_return,
  );

  // Monthly gap: how much more per month to hit FIRE by target age
  let monthlyGap = 0;
  if (years !== null && years > yearsRemaining) {
    // Need more savings — calculate required annual savings via FV of annuity
    const r = profile.expected_return;
    const n = yearsRemaining;
    if (r > 0 && n > 0) {
      const futureValueOfCurrent = currentNetWorth * Math.pow(1 + r, n);
      const remaining = targetFire - futureValueOfCurrent;
      if (remaining > 0) {
        const annuityFactor = (Math.pow(1 + r, n) - 1) / r;
        const requiredAnnual = remaining / annuityFactor;
        const additionalAnnual = requiredAnnual - annualSavings;
        monthlyGap = Math.max(0, additionalAnnual / 12);
      }
    }
  }

  return {
    currentNetWorth,
    fireNumber: targetFire,
    percentage: Math.min(100, (currentNetWorth / targetFire) * 100),
    yearsToFire: years,
    monthlyGap: Math.round(monthlyGap),
    coastFireNumber: coastTarget,
    isCoastFire: currentNetWorth >= coastTarget,
  };
}
