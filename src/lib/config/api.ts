/** Delay between sequential price API calls (ms). Keeps requests under rate limits.
 *  Alpha Vantage: 1 req/sec free tier. Finnhub: 60/min. 1200ms is safe for both. */
export const API_RATE_LIMIT_DELAY_MS = 1200;
