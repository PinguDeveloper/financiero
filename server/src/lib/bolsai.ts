import type { StockIndicators } from "./stockScraper.js";

type Fundamentals = Partial<Record<"pl" | "pvp" | "roe" | "lpa" | "vpa", number | null>> & { reference_date?: string };

export type FundamentalsCheck = {
  lpa: number | null;
  vpa: number | null;
  referenceDate: string | null;
  /** Indicadores em que a bolsai e o leitor de páginas diferem mais de 10%. */
  divergences: string[];
};

// O plano gratuito tem limite diário, então cada ticker fica 6 h em memória.
const cache = new Map<string, { until: number; data: Fundamentals | null }>();

async function fetchFundamentals(ticker: string): Promise<Fundamentals | null> {
  const key = process.env.BOLSAI_API_KEY?.trim();
  if (!key || !/^[A-Z]{4}(3|4|5|6|11)$/.test(ticker)) return null;
  const hit = cache.get(ticker);
  if (hit && hit.until > Date.now()) return hit.data;

  let data: Fundamentals | null = null;
  let ttl = 6 * 60 * 60 * 1000;
  try {
    const res = await fetch(`https://api.usebolsai.com/api/v1/fundamentals/${ticker}`, {
      headers: { "X-API-Key": key },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) data = (await res.json()) as Fundamentals;
    else if (res.status !== 404) {
      console.warn("[bolsai] resposta", res.status);
      ttl = 5 * 60 * 1000;
    }
  } catch {
    ttl = 5 * 60 * 1000;
  }
  cache.set(ticker, { until: Date.now() + ttl, data });
  return data;
}

/** P/L, P/VP e ROE da bolsai prevalecem; o restante continua vindo do leitor de páginas. */
export async function withBolsai(
  ticker: string,
  scraped: Promise<StockIndicators | null>
): Promise<(StockIndicators & { fundamentals?: FundamentalsCheck }) | null> {
  const [base, b] = await Promise.all([scraped, fetchFundamentals(ticker)]);
  if (!b) return base;
  const differs = (x?: number | null, y?: number | null) =>
    x != null && y != null && x !== 0 && Math.abs(x - y) / Math.abs(x) > 0.1;
  const divergences = [
    differs(b.pl, base?.pl) ? "P/L" : "",
    differs(b.pvp, base?.pvp) ? "P/VP" : "",
  ].filter(Boolean);
  return {
    ...(base ?? {}),
    pl: b.pl ?? base?.pl ?? null,
    pvp: b.pvp ?? base?.pvp ?? null,
    roe: b.roe ?? base?.roe ?? null,
    fundamentals: {
      lpa: b.lpa ?? null,
      vpa: b.vpa ?? null,
      referenceDate: b.reference_date ?? null,
      divergences,
    },
  } as StockIndicators & { fundamentals: FundamentalsCheck };
}
