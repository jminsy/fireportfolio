import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

type RateLimitAction = "parse" | "chat";

const FREE_LIMITS: Record<RateLimitAction, number> = {
  parse: 10,   // 10 AI parse calls per hour
  chat:  50,   // 50 AI chat messages per hour
};

const PREMIUM_LIMITS: Record<RateLimitAction, number> = {
  parse: 50,   // 50 AI parse calls per hour
  chat:  300,  // 300 AI chat messages per hour
};

// TODO: wire to subscriptions table / Stripe when billing is implemented
async function isPremium(_supabase: SupabaseClient<Database>, _userId: string): Promise<boolean> {
  return false;
}

/**
 * Check and record a rate limit event.
 * Returns an error string if the user is over limit, null if OK.
 * Non-atomic (check-then-insert) — acceptable for abuse prevention at this scale.
 */
export async function checkRateLimit(
  supabase: SupabaseClient<Database>,
  userId: string,
  action: RateLimitAction,
): Promise<string | null> {
  const limits = (await isPremium(supabase, userId)) ? PREMIUM_LIMITS : FREE_LIMITS;
  const limit = limits[action];
  const windowStart = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  const { count, error: countError } = await supabase
    .from("ai_rate_events")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("action", action)
    .gte("created_at", windowStart);

  if (countError) {
    // Fail open — don't block on rate limit DB errors
    console.error("Rate limit check failed:", countError.message);
    return null;
  }

  if ((count ?? 0) >= limit) {
    const label = action === "parse" ? "AI parsing" : "AI chat";
    return `Rate limit reached (${limit} ${label} requests/hour). Try again later.`;
  }

  // Record the event (best-effort — don't block on failure)
  await supabase.from("ai_rate_events").insert({ user_id: userId, action });

  return null;
}
