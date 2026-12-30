import { useState } from "react";
import { parseProventos, porAno } from "../lib/proventos";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 4 });

export function ProventosPaste({ onAverage }: { onAverage: (value: number) => void }) {
  const [text, setText] = useState("");
  const [liquido, setLiquido] = useState(false);
  const [years, setYears] = useState<ReturnType<typeof porAno> | null>(null);
  const [message, setMessage] = useState("");

  function calculate(net: boolean) {
    const rows = parseProventos(text);
    const result = porAno(rows, net);
    const average = result.reduce((s, y) => s + y.total, 0) / 3;
    if (!average) {
      setYears(null);
      setMessage("Não encontrei proventos dos últimos 3 anos fechados. Copie as colunas tipo, data com, pagamento e valor.");
      return;
    }
    setYears(result);
    onAverage(average);
    const missing = result.filter((y) => !y.pagamentos).map((y) => y.ano);
    setMessage(
      `Média de ${brl(average)} preenchida (${rows.length} linhas lidas).` +
        (missing.length ? ` Atenção: nada em ${missing.join(" e ")}. Confira se a tabela está completa.` : "")
    );
  }

  return (
    <details className="mt-4 rounded-lg border border-surface-border p-3">
      <summary className="cursor-pointer text-accent">Colar tabela de proventos</summary>
      <textarea aria-label="Tabela de proventos" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="JSCP  30/05/2025  01/07/2025  0,02353" className="mt-2 w-full rounded-lg border border-surface-border bg-surface p-2 text-ink" />
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => calculate(liquido)} className="rounded-lg bg-accent px-4 py-2 font-medium text-white">Calcular</button>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={liquido} onChange={(e) => { setLiquido(e.target.checked); if (years) calculate(e.target.checked); }} />
          Descontar IR do JCP (líquido)
        </label>
      </div>
      {message ? <p className="mt-2 text-xs">{message}</p> : null}
      {years ? (
        <table className="mt-2 w-full text-left">
          <thead><tr><th>Ano</th><th>Pagamentos</th><th>Total por ação</th></tr></thead>
          <tbody>
            {years.map((y) => (
              <tr key={y.ano} className="border-t border-surface-border"><td>{y.ano}</td><td>{y.pagamentos}</td><td className="text-ink">{brl(y.total)}</td></tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <p className="mt-2 text-xs text-slate-400">Valores como colados, pela data com, sem ajuste por bonificação ou desdobramento.</p>
    </details>
  );
}
