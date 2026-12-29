import type { InstallmentPlan } from "../types";
import { formatBRL } from "../lib/format";

export function UpcomingInstallments({ plans }: { plans: InstallmentPlan[] }) {
  const next = plans
    .flatMap((p) => {
      const paid = new Set(p.paidInstallments.map((x) => x.number));
      let n = 1;
      while (paid.has(n)) n++;
      if (n > p.totalInstallments) return [];
      const [y = 0, m = 1, d = 1] = p.firstDueDate.slice(0, 10).split("-").map(Number);
      const last = new Date(y, m - 1 + n, 0).getDate();
      return [{ plan: p, n, due: new Date(y, m - 2 + n, Math.min(d, last)) }];
    })
    .sort((a, b) => a.due.getTime() - b.due.getTime())
    .slice(0, 4);

  return (
    <section className="rounded-2xl border border-surface-border bg-surface-raised p-5">
      <h2 className="font-semibold text-ink">Parcelas a vencer</h2>
      {next.length === 0 ? <p className="mt-3 text-sm text-slate-400">Nenhuma parcela pendente.</p> : null}
      <ul className="mt-2 divide-y divide-surface-border text-sm">
        {next.map(({ plan, n, due }) => (
          <li key={plan.id} className="flex justify-between gap-3 py-2 text-slate-300">
            <span>
              {plan.description} ({n}/{plan.totalInstallments}) · {due.toLocaleDateString("pt-BR")}
            </span>
            <b className="text-ink">{formatBRL(plan.installmentAmount)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
