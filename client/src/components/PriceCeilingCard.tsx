import { useEffect, useState } from "react";
import { apiBase, type AssetAnalysis } from "../lib/assetAnalysis";
import { formatBRL } from "../lib/format";
import { parseDecimalBR } from "../lib/parseDecimal";
import { analyzeDividends, analyzeGraham } from "../lib/priceCeiling";

const date = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

export function PriceCeilingCard({ ticker, isFii }: { ticker: string; isFii: boolean }) {
  const [asset, setAsset] = useState<AssetAnalysis | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [rateStr, setRateStr] = useState(isFii ? "10" : "6");

  useEffect(() => setRateStr(isFii ? "10" : "6"), [isFii]);

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus("loading");
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(`${apiBase()}/api/public/assets/${encodeURIComponent(ticker)}?range=max`, { signal: ctrl.signal });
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

  if (status !== "ok" || !asset) {
    return <p className="mt-5 text-sm text-slate-300">{status === "error" ? "Não foi possível buscar os dados." : "Calculando preço teto…"}</p>;
  }

  const rate = parseDecimalBR(rateStr);
  const div = analyzeDividends(asset);
  const bazin = div && rate && rate > 0 ? div.projected / (rate / 100) : null;
  const graham = isFii ? null : analyzeGraham(asset, div?.avg12 ?? 0);
  const available = [bazin, graham?.value ?? null].filter((v): v is number => v != null);
  const final = available.length ? Math.min(...available) : null;
  const money = (v: number | null) => (v == null ? "Não calculável" : formatBRL(v));

  return (
    <div className="mt-5 rounded-lg border border-accent/35 bg-accent/10 px-4 py-3 text-sm text-slate-300">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-ink">Preço teto de {ticker}</span>
        <label className="flex items-center gap-2 text-xs">
          Dividend yield desejado (%)
          <input value={rateStr} onChange={(e) => setRateStr(e.target.value)} inputMode="decimal" className="w-16 rounded-md border border-surface-border bg-surface px-2 py-1 text-ink" />
        </label>
      </div>

      <p className="mt-3 text-xs">Teto conservador</p>
      <p className="text-2xl font-bold text-ink">{money(final)}</p>
      {final == null ? <p>Dados insuficientes para um preço teto confiável.</p> : null}
      {final != null && available.length === 1 && !isFii ? <p className="text-xs">Baseado em apenas um método.</p> : null}
      {final != null && asset.price ? (
        <p className={asset.price <= final ? "text-income" : "text-expense"}>
          Preço atual {formatBRL(asset.price)}, {asset.price <= final ? "abaixo" : "acima"} do teto
        </p>
      ) : null}

      <dl className="mt-3 space-y-1">
        <div className="flex justify-between"><dt>Bazin (dividendos)</dt><dd className="text-ink">{money(bazin)}</dd></div>
        {graham ? <div className="flex justify-between"><dt>Graham</dt><dd className="text-ink">{money(graham.value)}</dd></div> : null}
      </dl>
      {graham?.reason ? <p className="text-xs text-slate-400">{graham.reason}</p> : null}

      <details className="mt-3 text-xs text-slate-400">
        <summary className="cursor-pointer text-accent">Como foi calculado</summary>
        {div ? (
          <>
            <p className="mt-2">Proventos brutos por ação, pela data ex (acima de {formatBRL(div.cap)} no ano é tratado como não recorrente):</p>
            <ul>
              {div.years.map((y) => (
                <li key={y.year}>{y.year}: {formatBRL(y.total)}{y.total > y.used ? `, considerado ${formatBRL(y.used)}` : ""}</li>
              ))}
            </ul>
            <p className="mt-1">Média ajustada: {formatBRL(div.average)} · Últimos 12 meses: {formatBRL(div.avg12)} · Média anual de 24 meses: {formatBRL(div.avg24)}</p>
            <p>Dividendo projetado (o menor dos três, com o mesmo limite): {formatBRL(div.projected)}. Bazin = projetado ÷ {rateStr}%.</p>
          </>
        ) : (
          <p className="mt-2">Bazin exige 3 anos completos de proventos e pagamento nos últimos 12 meses.</p>
        )}
        {graham?.value != null && graham.lpa && graham.vpa ? (
          <p className="mt-1">Graham = √(22,5 × LPA {formatBRL(graham.lpa)} × VPA {formatBRL(graham.vpa)}). LPA e VPA derivados de preço, P/L e P/VP.</p>
        ) : null}
        <p className="mt-1">O teto conservador é o menor entre os métodos calculáveis.</p>
      </details>

      <p className="mt-2 text-xs text-slate-400">
        Consulta em {date(asset.updatedAt)}{asset.lastDividend ? ` · último provento ex em ${date(asset.lastDividend.date)}` : ""}. Fontes: Yahoo Finance, Brapi e sites de indicadores. Não é recomendação de compra.
      </p>
    </div>
  );
}
