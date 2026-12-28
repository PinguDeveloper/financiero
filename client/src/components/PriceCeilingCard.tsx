import { useEffect, useState } from "react";
import { apiBase, type AssetAnalysis } from "../lib/assetAnalysis";
import { formatBRL } from "../lib/format";
import { parseDecimalBR } from "../lib/parseDecimal";

/** Dividendo anual por cota: média de 4 anos fechados (ações) ou últimos 12 meses. */
function annualDividend(a: AssetAnalysis, useAverage: boolean) {
  const year = new Date().getFullYear();
  if (useAverage && a.dividends.some((d) => Number(d.date.slice(0, 4)) <= year - 4)) {
    const sum = a.dividends
      .filter((d) => {
        const y = Number(d.date.slice(0, 4));
        return y >= year - 4 && y < year;
      })
      .reduce((s, d) => s + d.amount, 0);
    if (sum > 0) return { value: sum / 4, basis: `média de ${year - 4} a ${year - 1}` };
  }
  const dy = a.indicators.find((i) => i.key === "dy")?.value ?? a.dividendYield12m;
  if (!a.price || !dy || dy <= 0) return null;
  return { value: (a.price * dy) / 100, basis: "apenas os últimos 12 meses" };
}

export function PriceCeilingCard({ ticker, isFii }: { ticker: string; isFii: boolean }) {
  const [asset, setAsset] = useState<AssetAnalysis | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [rateStr, setRateStr] = useState(isFii ? "10" : "6");

  useEffect(() => setRateStr(isFii ? "10" : "6"), [isFii]);

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus("loading");
    setAsset(null);
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `${apiBase()}/api/public/assets/${encodeURIComponent(ticker)}?range=5y`,
          { signal: ctrl.signal }
        );
        if (!res.ok) throw new Error();
        setAsset((await res.json()) as AssetAnalysis);
        setStatus("ok");
      } catch {
        if (!ctrl.signal.aborted) setStatus("error");
      }
    }, 600);
    return () => {
      window.clearTimeout(id);
      ctrl.abort();
    };
  }, [ticker]);

  const rate = parseDecimalBR(rateStr);
  const dividend = asset ? annualDividend(asset, !isFii) : null;
  const ceiling = dividend && rate && rate > 0 ? dividend.value / (rate / 100) : null;

  const indicator = (...keys: string[]) =>
    asset?.indicators.find((i) => keys.includes(i.key))?.value ?? null;
  const pl = indicator("pl", "pe");
  const pvp = indicator("pvp");
  const price = asset?.price ?? null;
  const graham =
    !isFii && price && pl && pl > 0 && pvp && pvp > 0
      ? Math.sqrt(22.5 * (price / pl) * (price / pvp))
      : null;

  return (
    <div className="mt-5 rounded-lg border border-accent/35 bg-accent/10 px-4 py-3 text-sm text-slate-300">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-white">Preço teto de {ticker}</span>
        <label className="flex items-center gap-2 text-xs">
          Retorno desejado (% ao ano)
          <input
            value={rateStr}
            onChange={(e) => setRateStr(e.target.value)}
            inputMode="decimal"
            className="w-16 rounded-md border border-surface-border bg-surface px-2 py-1 text-white"
          />
        </label>
      </div>

      {status === "loading" ? <p className="mt-2">Buscando indicadores…</p> : null}
      {status === "error" ? <p className="mt-2">Não foi possível buscar os dados deste ativo.</p> : null}

      {status === "ok" ? (
        <>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {ceiling ? formatBRL(ceiling) : "Não calculável"}
          </p>
          {ceiling && price ? (
            <p className={price <= ceiling ? "text-income" : "text-expense"}>
              Preço atual {formatBRL(price)}, {price <= ceiling ? "abaixo" : "acima"} do teto
            </p>
          ) : null}
          {dividend ? (
            <p className="mt-1 text-xs text-slate-400">
              Dividendo anual de {formatBRL(dividend.value)} por cota ({dividend.basis}).
            </p>
          ) : null}
          {graham ? <p className="mt-2">Referência de Graham: {formatBRL(graham)}</p> : null}
          <p className="mt-2 text-xs text-slate-400">
            Estimativa baseada em dados passados. Não é recomendação de compra.
          </p>
        </>
      ) : null}
    </div>
  );
}
