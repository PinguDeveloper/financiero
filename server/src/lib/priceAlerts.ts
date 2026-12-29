import webpush from "web-push";
import { prisma } from "../db.js";
import { resolveMarketQuote } from "./marketQuotes.js";

export const vapidPublicKey = () => process.env.VAPID_PUBLIC_KEY?.trim() ?? null;

let running = false;

/** Verifica os alertas pendentes e devolve quantos foram entregues. */
export async function checkPriceAlerts(): Promise<number> {
  const publicKey = vapidPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (running || !publicKey || !privateKey) return 0;
  running = true;
  let sent = 0;
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:contato@example.com", publicKey, privateKey);
    const alerts = await prisma.priceAlert.findMany({
      where: { triggeredAt: null },
      include: { user: { include: { pushSubscriptions: true } } },
    });
    for (const ticker of new Set(alerts.map((a) => a.ticker))) {
      const price = (await resolveMarketQuote(ticker).catch(() => null))?.price;
      if (!price) continue;
      for (const a of alerts.filter((x) => x.ticker === ticker)) {
        if (a.direction === "below" ? price > a.target : price < a.target) continue;
        const payload = JSON.stringify({
          title: `${ticker} chegou ao seu alvo`,
          body: `Preço atual: R$ ${price.toFixed(2).replace(".", ",")} · Alvo: R$ ${a.target.toFixed(2).replace(".", ",")}`,
        });
        let delivered = false;
        for (const s of a.user.pushSubscriptions) {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { urgency: "high", TTL: 86400 });
            delivered = true;
          } catch (err) {
            const code = (err as { statusCode?: number }).statusCode;
            if (code === 404 || code === 410) await prisma.pushSubscription.deleteMany({ where: { id: s.id } });
            else console.error("[alertas] falha no push", code);
          }
        }
        if (delivered) {
          await prisma.priceAlert.updateMany({ where: { id: a.id }, data: { triggeredAt: new Date() } });
          sent++;
        }
      }
    }
  } finally {
    running = false;
  }
  return sent;
}
