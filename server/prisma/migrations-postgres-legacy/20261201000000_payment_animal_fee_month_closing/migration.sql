-- Baixa de pagamento (data e forma) nos lancamentos.
ALTER TABLE "Transaction" ADD COLUMN "paidAt" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Transaction" ADD COLUMN "paymentMethod" TEXT NOT NULL DEFAULT '';

-- Mensalidade por animal.
ALTER TABLE "Animal" ADD COLUMN "monthlyFee" TEXT NOT NULL DEFAULT '0';
ALTER TABLE "Transaction" ADD COLUMN "animalId" TEXT;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Transaction_animalId_idx" ON "Transaction"("animalId");

-- Fechamento de mes (lancamentos retroativos vao pro mes seguinte).
ALTER TABLE "ClinicSettings" ADD COLUMN "closedThrough" TEXT NOT NULL DEFAULT '';
