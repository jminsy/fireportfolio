"use server";

import Anthropic from "@anthropic-ai/sdk";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAction } from "@/lib/action";
import { AI_MODEL, AI_MAX_TOKENS_PARSE, AI_MAX_TOKENS_CHAT } from "@/lib/config/ai";
import { MAX_ASSET_NAME_LENGTH, MAX_TICKER_LENGTH } from "@/lib/config/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import type { AssetType, Currency } from "@/types/portfolio";
import type { Tables, TablesInsert, TablesUpdate } from "@/lib/supabase/database.types";

export type ParsedAsset = {
  type: AssetType;
  name: string;
  ticker: string | null;
  quantity: number;
  cost_basis: number;
  currency: Currency;
};

const SYSTEM_PROMPT = `Extract assets from the user's portfolio description.
Return ONLY a valid JSON array. Each item: { type, name, ticker, quantity, cost_basis, currency }.
Asset types: stock, etf, crypto, cash, bond, real_estate, other.
If cost basis unknown: use 0. Default currency: USD. Infer type from context (VTI→etf, BTC→crypto, AAPL→stock).
ticker: null for cash, real estate, or assets without a symbol.`;

export async function parseAssetsWithAI(
  text: string
): Promise<{ assets: ParsedAsset[] } | { error: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const rateLimitError = await checkRateLimit(supabase, user.id, "parse");
  if (rateLimitError) return { error: rateLimitError };

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return { error: "ANTHROPIC_API_KEY not configured. Add it to .env.local." };
  }

  const client = new Anthropic({ apiKey });

  try {
    const message = await client.messages.create({
      model: AI_MODEL,
      max_tokens: AI_MAX_TOKENS_PARSE,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: text }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      return { error: "Unexpected response from AI." };
    }

    // Strip markdown code fences if present
    const raw = content.text.trim().replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { error: "AI returned invalid JSON. Try rephrasing your input." };
    }

    if (!Array.isArray(parsed)) {
      return { error: "AI returned unexpected format. Try rephrasing your input." };
    }

    const VALID_TYPES: AssetType[] = ["stock", "etf", "crypto", "cash", "bond", "real_estate", "other"];
    const VALID_CURRENCIES: Currency[] = ["USD", "CAD", "EUR", "GBP"];

    const assets: ParsedAsset[] = parsed.map((item) => {
      const raw = item as Record<string, unknown>;
      return {
        type: VALID_TYPES.includes(raw.type as AssetType) ? (raw.type as AssetType) : "other",
        name: typeof raw.name === "string" ? raw.name : "Unknown Asset",
        ticker: typeof raw.ticker === "string" ? raw.ticker : null,
        quantity: typeof raw.quantity === "number" ? raw.quantity : 0,
        cost_basis: typeof raw.cost_basis === "number" ? raw.cost_basis : 0,
        currency: VALID_CURRENCIES.includes(raw.currency as Currency) ? (raw.currency as Currency) : "USD",
      };
    });

    return { assets };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return { error: `AI request failed: ${msg}` };
  }
}

export async function saveAssetsToPortfolio(
  assets: ParsedAsset[]
): Promise<{ error: string } | null> {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    redirect("/sign-in");
  }

  const { data: portfolio, error: portfolioError } = await supabase
    .from("portfolios")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (portfolioError || !portfolio) {
    return { error: "Portfolio not found. Complete step 1 first." };
  }

  const rows: TablesInsert<"assets">[] = assets.map((a) => ({
    portfolio_id: portfolio.id,
    type: a.type,
    name: a.name,
    ticker: a.ticker,
    quantity: a.quantity,
    cost_basis: a.cost_basis,
    currency: a.currency,
    current_price: 0,
  }));

  const { error: insertError } = await supabase.from("assets").insert(rows as never);
  if (insertError) {
    return { error: insertError.message };
  }

  return null;
}

export async function deleteAsset(id: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { error } = await supabase.from("assets").delete().eq("id", id);
  return error?.message ?? null;
}

export async function chatEditAsset(
  asset: Tables<"assets">,
  history: { role: "user" | "assistant"; content: string }[],
): Promise<{ reply: string; patch?: Partial<TablesUpdate<"assets">>; deleteRequested?: boolean }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { reply: "Not authenticated." };

  // Only count user turns (history includes assistant messages)
  const isUserMessage = history.length > 0;
  if (isUserMessage) {
    const rateLimitError = await checkRateLimit(supabase, user.id, "chat");
    if (rateLimitError) return { reply: rateLimitError };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { reply: "AI not configured." };

  const gaps: string[] = [];
  if (asset.cost_basis === 0) gaps.push("cost basis is $0");
  if (!asset.ticker && ["stock", "etf"].includes(asset.type)) gaps.push("no ticker symbol");

  const system = `You are a portfolio assistant helping the user edit an asset in their FIRE portfolio.

Asset: ${asset.name} (${asset.type}${asset.ticker ? ` — ${asset.ticker}` : ""})
Quantity: ${asset.quantity}
Cost basis: $${asset.cost_basis}/unit
Current price: $${asset.current_price}/unit
Currency: ${asset.currency}${gaps.length ? `\nPotential issues: ${gaps.join(", ")}` : ""}

Rules:
- Be concise (1-3 sentences). No filler.
- First message: acknowledge the asset, flag any issues, ask what they want to change.
- When you have enough info to apply a change, include a JSON patch wrapped in <patch></patch> tags at the end of your reply.
- Only include fields that are actually changing.
- Valid patch fields: name (string), ticker (string|null), type (stock|etf|crypto|cash|bond|real_estate|other), quantity (number), cost_basis (number), current_price (number), currency (USD|CAD|EUR|GBP).
- If the user wants to delete this asset, confirm once (ask "are you sure?"), then on confirmation reply with ONLY the tag <delete/> and nothing else.`;

  // Conversation always starts with a user message for the API
  const messages: { role: "user" | "assistant"; content: string }[] = [
    { role: "user", content: "I'd like to edit this asset." },
    ...history,
  ];

  const client = new Anthropic({ apiKey });
  try {
    const res = await client.messages.create({
      model: AI_MODEL,
      max_tokens: AI_MAX_TOKENS_CHAT,
      system,
      messages,
    });

    const raw = res.content[0].type === "text" ? res.content[0].text : "";

    if (/<delete\s*\/>/.test(raw)) {
      return { reply: "", deleteRequested: true };
    }

    const patchMatch = raw.match(/<patch>([\s\S]*?)<\/patch>/);
    let patch: Partial<TablesUpdate<"assets">> | undefined;
    if (patchMatch) {
      try {
        const parsed = JSON.parse(patchMatch[1].trim()) as Record<string, unknown>;
        const ALLOWED = ["name", "ticker", "type", "quantity", "cost_basis", "current_price", "currency"];
        const VALID_PATCH_TYPES = new Set(["stock", "etf", "crypto", "cash", "bond", "real_estate", "other"]);
        const VALID_PATCH_CURRENCIES = new Set(["USD", "CAD", "EUR", "GBP"]);

        const validated: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (!ALLOWED.includes(k)) continue;
          if (k === "name") {
            if (typeof v === "string" && v.trim().length > 0 && v.length <= MAX_ASSET_NAME_LENGTH) validated[k] = v.trim();
          } else if (k === "ticker") {
            if (v === null) validated[k] = null;
            else if (typeof v === "string" && v.length <= MAX_TICKER_LENGTH) validated[k] = v.toUpperCase().trim();
          } else if (k === "type") {
            if (VALID_PATCH_TYPES.has(v as string)) validated[k] = v;
          } else if (k === "currency") {
            if (VALID_PATCH_CURRENCIES.has(v as string)) validated[k] = v;
          } else if (k === "quantity" || k === "cost_basis" || k === "current_price") {
            if (typeof v === "number" && isFinite(v) && v >= 0) validated[k] = v;
          }
        }
        if (Object.keys(validated).length > 0) {
          patch = validated as Partial<TablesUpdate<"assets">>;
        }
      } catch { /* ignore bad JSON */ }
    }

    return {
      reply: raw.replace(/<patch>[\s\S]*?<\/patch>/, "").trim(),
      patch,
    };
  } catch (err) {
    return { reply: `Error: ${err instanceof Error ? err.message : "Unknown"}` };
  }
}

export const updateAsset = createAction(
  "updateAsset",
  async (
    id: string,
    data: Pick<TablesUpdate<"assets">, "name" | "ticker" | "quantity" | "cost_basis" | "current_price" | "type" | "currency">,
  ) => {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/sign-in");

    const { error } = await supabase.from("assets").update(data as never).eq("id", id);
    if (error) throw new Error(error.message);
  },
);
