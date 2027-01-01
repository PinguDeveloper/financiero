import { useState } from "react";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function Slider({ label, value, min, max, step, onChange, show }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show?: string }) {
  return (
    <label className="block text-sm text-slate-400">
      <span className="flex justify-between gap-3">{label}<b className="tabular-nums text-ink">{show ?? brl(value)}</b></span>
      <input type="range" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 h-8 w-full accent-[#6d5ce8]" />
    </label>
  );
}

function Orcamento() {
  const [income, setIncome] = useState(4000);
  const [home, setHome] = useState(1400);
  const [food, setFood] = useState(900);
  const [fun, setFun] = useState(500);
  const left = income - home - food - fun;
  const parts = [["Moradia", home, "#6d5ce8"], ["Mercado", food, "#38bdf8"], ["Lazer", fun, "#f59e0b"], ["Sobra", Math.max(left, 0), "#34d399"]] as const;
  const total = parts.reduce((s, p) => s + p[1], 0) || 1;
  let acc = 0;
  const ring = parts.map(([, v, c]) => `${c} ${(acc / total) * 100}% ${((acc += v) / total) * 100}%`).join(",");
  return (
    <div className="grid items-center gap-8 md:grid-cols-2">
      <div className="space-y-3">
        <Slider label="Quanto entra" value={income} min={1000} max={15000} step={100} onChange={setIncome} />
        <Slider label="Moradia" value={home} min={0} max={6000} step={50} onChange={setHome} />
        <Slider label="Mercado" value={food} min={0} max={4000} step={50} onChange={setFood} />
        <Slider label="Lazer" value={fun} min={0} max={3000} step={50} onChange={setFun} />
      </div>
      <div className="flex flex-col items-center gap-4">
        <div className="grid h-52 w-52 place-items-center rounded-full" style={{ background: `conic-gradient(${ring})` }}>
          <div className="grid h-36 w-36 place-items-center rounded-full bg-surface-raised text-center">
            <p className="text-xs text-slate-400">{left >= 0 ? "Sobra" : "Falta"}<b className={`block text-xl ${left >= 0 ? "text-income" : "text-expense"}`}>{brl(Math.abs(left))}</b></p>
          </div>
        </div>
        <ul className="flex flex-wrap justify-center gap-3 text-xs">
          {parts.map(([n, , c]) => <li key={n} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{n}</li>)}
        </ul>
      </div>
    </div>
  );
}

function Meta() {
  const [goal, setGoal] = useState(6000);
  const [monthly, setMonthly] = useState(400);
  const months = Math.ceil(goal / monthly);
  const [picked, setPicked] = useState<number | null>(null);
  // No máximo 36 colunas, para dar para tocar no celular; a última é sempre o mês final.
  const count = Math.min(months, 36);
  const bars = Array.from({ length: count }, (_, i) => Math.ceil(((i + 1) * months) / count));
  const month = picked && bars.includes(picked) ? picked : months;
  return (
    <div className="space-y-5">
      <Slider label="Quero juntar" value={goal} min={500} max={50000} step={500} onChange={setGoal} />
      <Slider label="Guardando por mês" value={monthly} min={50} max={3000} step={50} onChange={setMonthly} />
      <p className="text-center text-slate-400"><b className="font-display text-5xl text-accent">{months}</b> {months === 1 ? "mês" : "meses"} para chegar lá</p>
      <div>
        <p aria-live="polite" className="mb-2 text-center text-sm text-slate-400">
          Mês {month}: você terá <b className="text-lg tabular-nums text-ink">{brl(Math.min(month * monthly, goal))}</b>
        </p>
        <div className="flex h-28 gap-px" onMouseLeave={() => setPicked(null)}>
          {bars.map((m) => (
            <button key={m} type="button" aria-label={`Mês ${m}: ${brl(Math.min(m * monthly, goal))}`} onMouseEnter={() => setPicked(m)} onFocus={() => setPicked(m)} onClick={() => setPicked(m)} className="flex h-full flex-1 items-end">
              <span className={`w-full rounded-t transition-all ${m === month ? "bg-accent" : "bg-accent/40"}`} style={{ height: `${(Math.min(m * monthly, goal) / goal) * 100}%` }} />
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">Passe o mouse ou toque numa coluna.</p>
      </div>
      <p className="text-center text-xs text-slate-500">Simulação simples, sem rendimentos.</p>
    </div>
  );
}

function Alerta() {
  const [price, setPrice] = useState(38);
  const hit = price <= 34;
  return (
    <div className="mx-auto max-w-sm space-y-5 text-center">
      <div className={`min-h-[5.5rem] rounded-2xl border p-4 text-left transition ${hit ? "border-accent bg-accent/15" : "border-dashed border-surface-border"}`} aria-live="polite">
        {hit ? <p className="text-sm text-ink">🔔 <b>Ação chegou ao seu alvo</b><br />Preço atual {brl(price)} · Alvo {brl(34)}</p> : <p className="text-sm text-slate-400">Arraste o preço até {brl(34)} ou menos e veja o aviso chegar.</p>}
      </div>
      <Slider label="Preço de uma ação fictícia" value={price} min={28} max={45} step={1} onChange={setPrice} />
    </div>
  );
}

const TABS = [["Orçamento", Orcamento], ["Metas", Meta], ["Alertas", Alerta]] as const;

export function LandingDemo() {
  const [tab, setTab] = useState(0);
  const Current = TABS[tab]![1];
  return (
    <section id="experimente" className="py-16">
      <h2 className="text-center font-display text-3xl font-bold text-ink sm:text-4xl">Experimente antes de criar a conta</h2>
      <div className="mt-6 flex justify-center gap-2">
        {TABS.map(([name], i) => (
          <button key={name} type="button" aria-pressed={i === tab} onClick={() => setTab(i)} className={`rounded-full px-4 py-2 text-sm font-semibold ${i === tab ? "bg-accent text-white" : "border border-surface-border"}`}>{name}</button>
        ))}
      </div>
      <div className="mx-auto mt-6 max-w-3xl rounded-3xl border border-surface-border bg-surface-raised p-5 sm:p-8"><Current /></div>
    </section>
  );
}
