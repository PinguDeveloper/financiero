import { maskMoney, maskTicker } from "../lib/masks";
import { useEffect, useState } from "react";
import { allCatalogTickers } from "../data/b3TickerCatalog";
import { TickerChart } from "./TickerChart";
import { request } from "../lib/api";
import { formatBRL } from "../lib/format";
import { parseDecimalBR } from "../lib/parseDecimal";

type Alert = { id: string; ticker: string; target: number; direction: "below" | "above"; triggeredAt: string | null };

const toBytes = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

const field = "rounded-lg border border-surface-border bg-surface px-3 py-2 text-ink";

export function PriceAlertsCard() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [ticker, setTicker] = useState("");
  const [target, setTarget] = useState("");
  const [direction, setDirection] = useState<Alert["direction"]>("below");
  const [message, setMessage] = useState("");

  async function load() {
    const data = await request<{ alerts: Alert[]; publicKey: string | null }>("/api/alerts");
    setAlerts(data.alerts);
    setPublicKey(data.publicKey);
  }

  async function run(action: () => Promise<void>) {
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Algo deu errado.");
    }
  }

  useEffect(() => {
    void run(load);
  }, []);

  const enable = () =>
    run(async () => {
      if (!publicKey) throw new Error("As chaves VAPID ainda não estão no servidor.");
      if (!("serviceWorker" in navigator) || !("PushManager" in window))
        throw new Error("Sem suporte a notificações. No iPhone, abra pelo ícone da Tela de Início.");
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Permissão negada.");
      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) });
      await request("/api/alerts/subscribe", { method: "POST", body: JSON.stringify(sub) });
      setMessage("Notificações ativadas neste aparelho.");
    });

  const create = () =>
    run(async () => {
      const value = parseDecimalBR(target);
      await request("/api/alerts", { method: "POST", body: JSON.stringify({ ticker, target: value, direction }) });
      setTicker("");
      setTarget("");
      await load();
    });

  return (
    <section className="mb-6 rounded-xl border border-surface-border bg-surface-raised p-5 text-sm text-slate-300">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">Alertas de preço</h2>
        <button type="button" onClick={enable} className="rounded-lg border border-accent px-3 py-2 text-ink">
          Ativar notificações neste aparelho
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input aria-label="Ticker" list="tickers-alerta" autoComplete="off" placeholder="PSSA3" value={ticker} onChange={(e) => setTicker(maskTicker(e.target.value))} className={`${field} w-28`} />
        <select aria-label="Condição" value={direction} onChange={(e) => setDirection(e.target.value as Alert["direction"])} className={field}>
          <option value="below">cair até</option>
          <option value="above">subir até</option>
        </select>
        <input aria-label="Preço alvo" placeholder="Preço alvo (R$)" inputMode="decimal" value={target} onChange={(e) => setTarget(maskMoney(e.target.value))} className={`${field} w-40`} />
        <button type="button" onClick={create} className="rounded-lg bg-accent px-4 py-2 font-medium text-white">Criar alerta</button>
      </div>
      <datalist id="tickers-alerta">
        {allCatalogTickers().map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      {ticker.length >= 5 ? <TickerChart ticker={ticker} target={parseDecimalBR(target)} /> : null}
      {message ? <p className="mt-3">{message}</p> : null}
      <ul className="mt-3 divide-y divide-surface-border">
        {alerts.map((a) => (
          <li key={a.id} className="flex items-center justify-between py-2">
            <span>
              <b className="text-ink">{a.ticker}</b> {a.direction === "below" ? "cair até" : "subir até"} {formatBRL(a.target)}
              {a.triggeredAt ? " · avisado" : ""}
            </span>
            <button type="button" className="text-expense" onClick={() => run(async () => { await request(`/api/alerts/${a.id}`, { method: "DELETE" }); await load(); })}>
              Apagar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
