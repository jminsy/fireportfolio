/** FIRE calculation defaults — applied during onboarding, used in projections */
export const FIRE_DEFAULTS = {
  withdrawal_rate: 0.04,
  expected_return: 0.07,
  inflation_rate: 0.03,
  lean_multiplier: 0.6,
  fat_multiplier: 1.5,
} as const;

/** Age bounds for FIRE profile validation */
export const AGE_MIN = 16;
export const AGE_MAX = 100;

/** How many days of snapshot history to query for the net worth chart */
export const SNAPSHOT_HISTORY_DAYS = 365;

/** FIRE projection: minimum years to project ahead */
export const PROJECTION_MIN_YEARS = 40;

/** FIRE projection: years to add past target retirement age */
export const PROJECTION_BUFFER_YEARS = 10;
