import { useEffect, useState } from "react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiBase, type AssetAnalysis } from "../lib/assetAnalysis";
import { formatBRL } from "../lib/format";

const RANGES = [["1mo", "1M"], ["6mo", "6M"], ["1y", "1A"]] as const;
const day = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

export function TickerChart({ ticker, target }: { ticker: string; target: number | null }) {
  const [range, setRange] = useState<string>("6mo");
  const [asset, setAsset] = useState<AssetAnalysis | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus("loading");
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(`${apiBase()}/api/public/assets/${encodeURIComponent(ticker)}?range=${range}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error();
        setAsset((await res.json()) as AssetAnalysis);
        setStatus("ok");
      } catch {
        if (!ctrl.signal.aborted) setStatus("error");
      }
    }, 500);
    return () => {
      window.clearTimeout(id);
      ctrl.abort();
    };
  }, [ticker, range]);

  if (status !== "ok" || !asset) {
    return <p className="mt-4">{status === "error" ? "Não foi possível carregar o gráfico." : "Carregando gráfico…"}</p>;
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <p>
          {ticker} · preço atual{" "}
          <b className="text-xl text-ink">{asset.price ? formatBRL(asset.price) : "indisponível"}</b>
        </p>
        <div className="flex gap-1">
          {RANGES.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={range === value} onClick={() => setRange(value)} className={`rounded-lg px-3 py-1 text-xs font-semibold ${range === value ? "bg-accent text-white" : "border border-surface-border"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {asset.history.length ? (
        <div className="mt-2 h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={asset.history}>
              <XAxis dataKey="date" tickFormatter={(v) => day(String(v)).slice(0, 5)} tick={{ fill: "#94a3b8", fontSize: 11 }} minTickGap={32} />
              <YAxis domain={["auto", "auto"]} tick={{ fill: "#94a3b8", fontSize: 11 }} width={44} tickFormatter={(v) => Number(v).toFixed(0)} />
              <Tooltip labelFormatter={(v) => day(String(v))} formatter={(v) => [formatBRL(Number(v)), "Fechamento"]} contentStyle={{ background: "rgb(var(--card))", border: "1px solid rgb(var(--line))" }} />
              <Area dataKey="close" stroke="#6d5ce8" fill="#6d5ce8" fillOpacity={0.18} strokeWidth={2} />
              {target ? <ReferenceLine y={target} stroke="rgb(var(--income))" strokeDasharray="4 4" ifOverflow="extendDomain" label={{ value: "alvo", fill: "#94a3b8", fontSize: 11 }} /> : null}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="mt-2">Sem histórico para este ativo.</p>
      )}
    </div>
  );
}
