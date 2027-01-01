import "dotenv/config";
import { createApp } from "./app.js";
import { checkDueInstallments } from "./lib/dueInstallments.js";
import { checkPriceAlerts } from "./lib/priceAlerts.js";

const port = Number(process.env.PORT ?? 4000);

const app = createApp();
app.listen(port, () => {
  console.log(`API em http://127.0.0.1:${port}`);
});

setInterval(() => {
  void checkPriceAlerts().catch(console.error);
  void checkDueInstallments().catch(console.error);
}, 5 * 60 * 1000);
