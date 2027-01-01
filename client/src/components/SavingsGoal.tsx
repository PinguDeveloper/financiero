import { useState } from "react";
import type { SavingsBox } from "../types";
import { formatBRL } from "../lib/format";
import { maskMoney } from "../lib/masks";
import { parseDecimalBR } from "../lib/parseDecimal";

const field = "min-w-0 rounded-lg border border-surface-border bg-surface-raised px-3 py-2 text-sm text-ink";

const monthLabel = (date: Date) => date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

export function SavingsGoal({
  box,
  onSave,
}: {
  box: SavingsBox;
  onSave: (id: string, goal: number | null, deadline: string | null) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [goalStr, setGoalStr] = useState("");
  const [deadline, setDeadline] = useState("");
  const [monthly, setMonthly] = useState<number | null>(null);
  const [error, setError] = useState("");

  const goal = box.goal ?? null;
  const missing = goal ? Math.max(goal - box.balance, 0) : 0;
  const percent = goal ? Math.min(Math.floor((box.balance / goal) * 100), 100) : 0;

  const now = new Date();
  let monthsLeft = 0;
  if (box.deadline) {
    const [y = 0, m = 1] = box.deadline.split("-").map(Number);
    monthsLeft = (y - now.getFullYear()) * 12 + (m - 1 - now.getMonth()) + 1;
  }
  const needed = monthsLeft > 0 ? missing / monthsLeft : null;
  const max = Math.max(Math.ceil(missing / 100) * 10, 100) * 2;
  const value = Math.min(monthly ?? Math.ceil((needed ?? missing / 12) / 10) * 10, max);
  const months = value > 0 ? Math.ceil(missing / value) : null;

  function open() {
    setGoalStr(goal ? maskMoney(goal.toFixed(2)) : "");
    // Metas antigas guardavam só mês e ano.
    setDeadline(box.deadline?.length === 7 ? `${box.deadline}-01` : (box.deadline ?? ""));
    setError("");
    setEditing(true);
  }

  async function save(nextGoal: number | null, nextDeadline: string | null) {
    try {
      await onSave(box.id, nextGoal, nextDeadline);
      setMonthly(null);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    }
  }

  if (editing) {
    const parsed = parseDecimalBR(goalStr);
    return (
      <div className="grid gap-2 text-xs text-slate-400">
        <label className="grid gap-1">
          Quanto quer juntar (R$)
          <input inputMode="decimal" value={goalStr} onChange={(e) => setGoalStr(maskMoney(e.target.value))} className={field} />
        </label>
        <label className="grid gap-1">
          Até quando (opcional)
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={field} />
        </label>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={!parsed} onClick={() => void save(parsed, deadline || null)} className="rounded-lg bg-accent px-3 py-2 font-semibold text-white disabled:opacity-50">Salvar meta</button>
          <button type="button" onClick={() => setEditing(false)}>Cancelar</button>
          {goal ? <button type="button" onClick={() => void save(null, null)} className="text-expense">Apagar meta</button> : null}
        </div>
        {error ? <p className="text-expense">{error}</p> : null}
      </div>
    );
  }

  if (!goal) {
    return (
      <button type="button" onClick={open} className="self-start text-sm font-medium text-accent">
        + Definir meta
      </button>
    );
  }

  return (
    <div className="grid gap-2 text-xs text-slate-400">
      <div className="flex justify-between gap-2">
        <span>
          <b className="text-base text-ink">{percent}%</b> de {formatBRL(goal)}
          {box.deadline ? ` até ${box.deadline.split("-").reverse().join("/")}` : ""}
        </span>
        <button type="button" onClick={open} className="text-accent">Editar meta</button>
      </div>
      <div role="progressbar" aria-label={`Meta de ${box.name}`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-surface-border">
        <div style={{ width: `${percent}%` }} className={`h-full rounded-full transition-all duration-700 ${percent === 100 ? "bg-income" : "bg-accent"}`} />
      </div>
      {missing === 0 ? (
        <p className="text-sm font-semibold text-income">🎉 Meta alcançada!</p>
      ) : (
        <>
          <p>
            Faltam <b className="text-ink">{formatBRL(missing)}</b>
            {needed != null ? `. Para cumprir o prazo, guarde ${formatBRL(needed)} por mês.` : box.deadline ? ". O prazo já passou." : "."}
          </p>
          <label className="grid gap-1">
            Se eu guardar {formatBRL(value)} por mês…
            <input type="range" min={10} max={max} step={10} value={value} onChange={(e) => setMonthly(Number(e.target.value))} className="w-full accent-[#6d5ce8]" />
          </label>
          {months ? (
            <p>
              chego lá em <b className="text-ink">{months} {months === 1 ? "mês" : "meses"}</b> ({monthLabel(new Date(now.getFullYear(), now.getMonth() + months - 1, 1))}), começando este mês.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
