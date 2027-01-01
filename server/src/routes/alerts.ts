import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { resolveMarketQuote } from "../lib/marketQuotes.js";
import { checkDueInstallments } from "../lib/dueInstallments.js";
import { checkPriceAlerts, vapidPublicKey } from "../lib/priceAlerts.js";
import { requireSubscription } from "../middleware/requireSubscription.js";
import { requireUser } from "../middleware/requireUser.js";

export const alertsRouter = Router();

// Chamado pelo agendador externo.
alertsRouter.get("/cron", async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.query.secret !== secret) return void res.status(401).json({ error: "Não autorizado" });
  res.json({
    sent: await checkPriceAlerts().catch(() => -1),
    parcelas: await checkDueInstallments().catch(() => -1),
  });
});

alertsRouter.use(requireUser, requireSubscription);

alertsRouter.get("/", async (req, res) => {
  const alerts = await prisma.priceAlert.findMany({ where: { userId: req.userId! }, orderBy: { createdAt: "desc" } });
  res.json({ alerts, publicKey: vapidPublicKey() });
});

const alertBody = z.object({
  ticker: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,7}$/),
  target: z.number().positive(),
  direction: z.enum(["below", "above"]),
});

alertsRouter.post("/", async (req, res) => {
  const body = alertBody.safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: "Confira o ticker e o preço." });
  if (!(await resolveMarketQuote(body.data.ticker))) return void res.status(400).json({ error: "Ativo não encontrado." });
  res.json(await prisma.priceAlert.create({ data: { ...body.data, userId: req.userId! } }));
});

alertsRouter.delete("/:id", async (req, res) => {
  await prisma.priceAlert.deleteMany({ where: { id: String(req.params.id), userId: req.userId! } });
  res.json({ ok: true });
});

const pushBody = z.object({
  endpoint: z.string().url().startsWith("https://"),
  keys: z.object({ p256dh: z.string(), auth: z.string() }),
});

alertsRouter.post("/subscribe", async (req, res) => {
  const body = pushBody.safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: "Inscrição inválida." });
  const { endpoint, keys } = body.data;
  const data = { userId: req.userId!, p256dh: keys.p256dh, auth: keys.auth };
  await prisma.pushSubscription.upsert({ where: { endpoint }, create: { endpoint, ...data }, update: data });
  res.json({ ok: true });
});
