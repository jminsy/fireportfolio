"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FIRE_DEFAULTS, AGE_MIN, AGE_MAX } from "@/lib/config/fire";
import type { FireType } from "@/types/portfolio";
import type { TablesInsert } from "@/lib/supabase/database.types";

const VALID_FIRE_TYPES: FireType[] = ["lean", "regular", "fat", "coast", "barista"];

export async function createFireProfile(data: {
  current_age: number;
  target_retirement_age: number;
  annual_income: number;
  monthly_expenses: number;
  fire_type: FireType;
}): Promise<string | null> {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/sign-in");

  const { current_age, target_retirement_age, annual_income, monthly_expenses, fire_type } = data;

  if (
    !Number.isFinite(current_age) || current_age < AGE_MIN || current_age > AGE_MAX ||
    !Number.isFinite(target_retirement_age) || target_retirement_age <= current_age ||
    !Number.isFinite(annual_income) || annual_income < 0 ||
    !Number.isFinite(monthly_expenses) || monthly_expenses < 0 ||
    !VALID_FIRE_TYPES.includes(fire_type)
  ) {
    return "Invalid input — check your values.";
  }

  const profileData: TablesInsert<"fire_profiles"> = {
    user_id: user.id,
    current_age,
    target_retirement_age,
    annual_income,
    monthly_expenses,
    fire_type,
    ...FIRE_DEFAULTS,
  };

  const { error: profileError } = await supabase
    .from("fire_profiles")
    .upsert(profileData as never, { onConflict: "user_id" });

  if (profileError) return profileError.message;

  const portfolioData: TablesInsert<"portfolios"> = {
    user_id: user.id,
    name: "My Portfolio",
    currency: "USD",
  };
  const { error: portfolioError } = await supabase
    .from("portfolios")
    .insert(portfolioData as never);
  if (portfolioError) return portfolioError.message;

  redirect("/onboarding/assets");
}
