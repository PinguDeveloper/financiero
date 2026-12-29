CREATE TABLE "PriceAlert" ("id" TEXT NOT NULL, "userId" TEXT NOT NULL, "ticker" TEXT NOT NULL, "target" DOUBLE PRECISION NOT NULL, "direction" TEXT NOT NULL, "triggeredAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "PriceAlert_pkey" PRIMARY KEY ("id"));
CREATE INDEX "PriceAlert_userId_idx" ON "PriceAlert"("userId");
ALTER TABLE "PriceAlert" ADD CONSTRAINT "PriceAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PriceAlert" ENABLE ROW LEVEL SECURITY;
CREATE TABLE "PushSubscription" ("id" TEXT NOT NULL, "userId" TEXT NOT NULL, "endpoint" TEXT NOT NULL, "p256dh" TEXT NOT NULL, "auth" TEXT NOT NULL, CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id"));
CREATE INDEX "PushSubscription_userId_idx" ON "PushSubscription"("userId");
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PushSubscription" ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");
