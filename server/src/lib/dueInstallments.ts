import webpush from "web-push";
import { prisma } from "../db.js";

/** Vencimento da parcela n (1 = primeira), respeitando meses mais curtos. */
export function dueDate(first: Date, n: number): string {
  const y = first.getUTCFullYear();
  const m = first.getUTCMonth() + n - 1;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(first.getUTCDate(), last))).toISOString().slice(0, 10);
}

let running = false;

/** Avisa, a partir das 9h de Brasília, as parcelas que vencem hoje ou amanhã. */
export async function checkDueInstallments(now = new Date()): Promise<number> {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const local = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  if (running || !publicKey || !privateKey || local.getUTCHours() < 9) return 0;
  running = true;
  let sent = 0;
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:contato@example.com", publicKey, privateKey);
    const today = local.toISOString().slice(0, 10);
    const tomorrow = new Date(local.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const plans = await prisma.installmentPlan.findMany({
      where: { user: { pushSubscriptions: { some: {} } } },
      include: { linkedTransactions: true, user: { include: { pushSubscriptions: true } } },
    });
    for (const plan of plans) {
      const paid = new Set(plan.linkedTransactions.map((t) => t.installmentNumber));
      // A primeira parcela não paga que vence hoje ou amanhã.
      let n = 0;
      for (let i = 1; i <= plan.totalInstallments && !n; i++) {
        const due = dueDate(plan.firstDueDate, i);
        if (!paid.has(i) && (due === today || due === tomorrow)) n = i;
      }
      if (!n || plan.notifiedNumber === n) continue;
      const value = Number(plan.installmentAmount).toFixed(2).replace(".", ",");
      const payload = JSON.stringify({
        title: `Parcela vence ${dueDate(plan.firstDueDate, n) === today ? "hoje" : "amanhã"}`,
        body: `${plan.description} (${n}/${plan.totalInstallments}) · R$ ${value}`,
      });
      let delivered = false;
      for (const s of plan.user.pushSubscriptions) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { urgency: "high", TTL: 86400 });
          delivered = true;
        } catch (err) {
          const code = (err as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await prisma.pushSubscription.deleteMany({ where: { id: s.id } });
          else console.error("[parcelas] falha no push", code);
        }
      }
      if (delivered) {
        await prisma.installmentPlan.updateMany({ where: { id: plan.id }, data: { notifiedNumber: n } });
        sent++;
      }
    }
  } finally {
    running = false;
  }
  return sent;
}
