/** AI model to use for portfolio parsing and chat. Override via ANTHROPIC_MODEL env var. */
export const AI_MODEL =
  process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5-20251001";

/** Max tokens for one-shot asset parsing responses */
export const AI_MAX_TOKENS_PARSE = 1024;

/** Max tokens for conversational chat replies */
export const AI_MAX_TOKENS_CHAT = 512;
