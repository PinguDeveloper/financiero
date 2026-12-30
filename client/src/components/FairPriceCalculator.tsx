import { useEffect, useState } from "react";
import { apiBase, type AssetAnalysis } from "../lib/assetAnalysis";
import { ProventosPaste } from "./ProventosPaste";
import { formatBRL } from "../lib/format";
import { parseDecimalBR } from "../lib/parseDecimal";

const toText = (v: number | null) => (v == null ? "" : v.toFixed(2).replace(".", ","));
const EMPTY = { price: "", dps: "", lpa: "", vpa: "", yield: "6", required: "12", growth: "5,5" };
type Key = keyof typeof EMPTY;

const FIELDS: [Key, string][] = [
  ["price", "Preço atual (R$)"],
  ["dps", "Média anual de dividendos + JCP dos últimos 3 anos (R$)"],
  ["yield", "Dividend yield mínimo (%)"],
  ["lpa", "LPA (R$)"],
  ["vpa", "VPA (R$)"],
  ["required", "Gordon: retorno exigido (%)"],
  ["growth", "Gordon: crescimento dos dividendos (%)"],
];

export function FairPriceCalculator() {
  const [ticker, setTicker] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setForm((f) => ({ ...f, price: "", dps: "", lpa: "", vpa: "" }));
    setMessage("");
    if (ticker.length < 5) return;
    const ctrl = new AbortController();
    const id = window.setTimeout(async () => {
      setMessage("Buscando dados…");
      try {
        const res = await fetch(`${apiBase()}/api/public/assets/${encodeURIComponent(ticker)}?range=5y`, { signal: ctrl.signal });
        if (!res.ok) throw new Error();
        const a = (await res.json()) as AssetAnalysis;
        const get = (key: string) => a.indicators.find((i) => i.key === key)?.value ?? null;
        const pl = get("pe");
        const pvp = get("pvp");
       const threeYearsAgo = new Date();
threeYearsAgo.setFullYear(threeYearsAgo.getFullYear() - 3);

const dps = a.dividends
  .filter((d) => new Date(d.date) >= threeYearsAgo)
  .reduce((s, d) => s + d.amount, 0) / 3;
        setForm((f) => ({
          ...f,
          price: toText(a.price),
          dps: toText(dps || null),
          lpa: toText(a.price && pl ? a.price / pl : null),
          vpa: toText(a.price && pvp ? a.price / pvp : null),
        }));
        setMessage("Confira os dados com o RI da empresa: os dividendos automáticos podem vir incompletos. Você pode editar qualquer campo.");
      } catch {
        if (!ctrl.signal.aborted) setMessage("Não foi possível buscar os dados. Preencha os campos.");
      }
    }, 600);
    return () => {
      window.clearTimeout(id);
      ctrl.abort();
    };
  }, [ticker]);

  const n = (key: Key) => parseDecimalBR(form[key]);
  const price = n("price");
  const dps = n("dps");
  const dy = n("yield");
  const lpa = n("lpa");
  const vpa = n("vpa");
  const r = n("required");
  const g = n("growth") ?? 0;

  const methods: [string, number | null][] = [
    ["Teto de Bazin", dps && dy && dy > 0 ? dps / (dy / 100) : null],
    ["Preço justo de Graham", lpa && vpa && lpa > 0 && vpa > 0 ? Math.sqrt(22.5 * lpa * vpa) : null],
    ["Preço justo de Gordon", dps && r && r > g ? (dps * (1 + g / 100)) / ((r - g) / 100) : null],
  ];
  const values = methods.flatMap(([, v]) => (v ? [v] : []));
  const lowest = values.length ? Math.min(...values) : null;

  const margin = (value: number) => {
    if (!price) return "";
    const m = ((value - price) / value) * 100;
    return `Margem de segurança: ${m.toFixed(1).replace(".", ",")}%`;
  };

  return (
    <section className="rounded-xl border border-surface-border bg-surface-raised p-5 text-sm text-slate-300">
      <h2 className="text-base font-semibold text-ink">Calculadora de preço justo</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          Ticker
          <input list="tickers-alerta" autoComplete="off" placeholder="ITUB4" value={ticker} onChange={(e) => setTicker(e.target.value.toUpperCase().trim())} className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-ink" />
        </label>
        {FIELDS.map(([key, label]) => (
          <label key={key}>
            {label}
            <input inputMode="decimal" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-ink" />
          </label>
        ))}
      </div>
      {message ? <p className="mt-3 text-xs text-slate-400">{message}</p> : null}
      <ProventosPaste key={ticker} onAverage={(v) => setForm((f) => ({ ...f, dps: toText(v) }))} />

      {lowest != null ? (
        <div className="mt-4 rounded-xl border border-accent/35 bg-accent/10 p-4">
          <p>Menor valor entre os métodos</p>
          <p className="text-3xl font-bold text-ink">{formatBRL(lowest)}</p>
          <p className={price && price > lowest ? "text-expense" : "text-income"}>{margin(lowest)}</p>
        </div>
      ) : null}
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {methods.map(([name, value]) => (
          <div key={name} className="rounded-xl border border-surface-border p-3">
            <p>{name}</p>
            <p className="text-xl font-bold text-ink">{value ? formatBRL(value) : "—"}</p>
            {value ? <p className="text-xs">{margin(value)}</p> : null}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-400">
        Margem negativa indica preço atual acima do valor. Cada método usa premissas próprias e não é recomendação de compra.
      </p>
    </section>
  );
}
