import type { AssetAnalysis } from "./assetAnalysis";

/** Um ano acima deste múltiplo da mediana tem o excesso tratado como não recorrente. */
const CAP = 1.5;

const median = (values: number[]) => {
  const v = [...values].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m]! : (v[m - 1]! + v[m]!) / 2;
};

function sumLastMonths(a: AssetAnalysis, months: number) {
  const end = new Date();
  const start = new Date(end);
  start.setMonth(start.getMonth() - months);
  return a.dividends
    .filter((d) => new Date(d.date) > start && new Date(d.date) <= end)
    .reduce((s, d) => s + d.amount, 0);
}

export function analyzeDividends(a: AssetAnalysis) {
  const now = new Date().getFullYear();
  const dates = a.dividends.map((d) => Number(d.date.slice(0, 4)));
  const first = dates.length ? Math.min(...dates) : now;
  // O primeiro ano da série pode estar incompleto, então só entra se houver algo antes dele.
  const from = Math.max(now - 5, first + 1);
  const years = [];
  for (let year = from; year < now; year++) {
    const total = a.dividends.filter((d) => d.date.startsWith(String(year))).reduce((s, d) => s + d.amount, 0);
    years.push({ year, total });
  }
  const avg12 = sumLastMonths(a, 12);
  const avg24 = sumLastMonths(a, 24) / 2;
  if (years.length < 3 || avg12 <= 0) return null;

  const mid = median(years.map((y) => y.total));
  if (mid <= 0) return null;
  const cap = mid * CAP;
  const adjusted = years.map((y) => ({ ...y, used: Math.min(y.total, cap) }));
  const average = adjusted.reduce((s, y) => s + y.used, 0) / adjusted.length;
  const projected = Math.min(average, Math.min(avg12, cap), Math.min(avg24, cap));
  return { years: adjusted, avg12, avg24, average, cap, projected };
}

export function analyzeGraham(a: AssetAnalysis, annualDividend: number) {
  const value = (key: string) => a.indicators.find((i) => i.key === key)?.value ?? null;
  const price = a.price;
  const pl = value("pe");
  const pvp = value("pvp");
  const roe = value("roe");
  if (!price || pl == null || pvp == null) return { value: null, reason: "Faltam P/L ou P/VP." };
  if (pl <= 0 || pvp <= 0) return { value: null, reason: "Prejuízo ou patrimônio negativo." };
  const lpa = price / pl;
  const vpa = price / pvp;
  if (pl > 30 || (roe != null && roe < 5)) {
    return { value: null, reason: "Lucro dos últimos 12 meses muito baixo para representar a empresa." };
  }
  if (pl < 3) return { value: null, reason: "Lucro atipicamente alto, possivelmente não recorrente." };
  if (annualDividend > lpa * 1.5) {
    return { value: null, reason: "Dividendos muito acima do lucro atual: o lucro pode estar distorcido." };
  }
  return { value: Math.sqrt(22.5 * lpa * vpa), reason: null, lpa, vpa };
}
