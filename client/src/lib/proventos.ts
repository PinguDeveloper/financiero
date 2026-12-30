export type Provento = { jcp: boolean; dataCom: string; pagamento: string; valor: number };

const DATE = "\\d{2}/\\d{2}/\\d{4}";
const ROW = new RegExp(
  `(JSCP|JCP|Juros(?: s(?:obre|/)? ?(?:o )?Capital(?: Pr[óo]prio)?)?|Dividendos?|Bonifica[çc][ãa]o)\\s+(${DATE})\\s+(${DATE}|-|—)\\s+(?:R\\$\\s*)?(\\d[\\d.]*,\\d+)`,
  "gi"
);

/** Lê uma tabela copiada (tipo, data com, pagamento, valor). Bonificações ficam de fora. */
export function parseProventos(text: string): Provento[] {
  return [...text.matchAll(ROW)]
    .filter((m) => !/^bonifica/i.test(m[1]!))
    .map((m) => ({
      jcp: !/^dividendo/i.test(m[1]!),
      dataCom: m[2]!,
      pagamento: m[3]!,
      valor: Number(m[4]!.replace(/\./g, "").replace(",", ".")),
    }));
}

/** Soma por ano (data com) dos 3 últimos anos fechados. */
export function porAno(rows: Provento[], liquido: boolean, anoAtual = new Date().getFullYear()) {
  return [anoAtual - 3, anoAtual - 2, anoAtual - 1].map((ano) => {
    const doAno = rows.filter((r) => Number(r.dataCom.slice(6)) === ano);
    const total = doAno.reduce((s, r) => {
      // IR do JCP: 17,5% em pagamentos a partir de 2026, 15% antes.
      const anoPagamento = Number(r.pagamento.slice(6)) || ano;
      const fator = liquido && r.jcp ? (anoPagamento >= 2026 ? 0.825 : 0.85) : 1;
      return s + r.valor * fator;
    }, 0);
    return { ano, pagamentos: doAno.length, total };
  });
}
