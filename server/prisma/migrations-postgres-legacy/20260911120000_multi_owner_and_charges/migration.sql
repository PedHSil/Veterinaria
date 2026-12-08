-- Adiciona o novo valor do enum usado pelas parcelas de cobranca avulsa.
ALTER TYPE "TransactionOrigin" ADD VALUE 'COBRANCA_AVULSA';

-- AttendanceService.value passa a ser opcional: fica em branco (pendente)
-- quando um VETERINARIO registra o atendimento; so ADMIN pode preenche-lo
-- depois, no fechamento do mes.
ALTER TABLE "AttendanceService" ALTER COLUMN "value" DROP NOT NULL;

-- ---- Animal passa a poder ter multiplos donos (Client) ----

-- CreateTable (m2m implicito Animal <-> Client, mesma convencao do Prisma
-- ja usada em "_AnimalToVisit": colunas "A"/"B" na ordem alfabetica dos
-- nomes dos models).
CREATE TABLE "_AnimalToClient" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- Preserva o dono atual de cada animal como o primeiro "owner" no novo
-- relacionamento muitos-para-muitos, antes de remover a coluna antiga.
INSERT INTO "_AnimalToClient" ("A", "B")
SELECT "id", "clientId" FROM "Animal" WHERE "clientId" IS NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "_AnimalToClient_AB_unique" ON "_AnimalToClient"("A", "B");

-- CreateIndex
CREATE INDEX "_AnimalToClient_B_index" ON "_AnimalToClient"("B");

-- AddForeignKey
ALTER TABLE "_AnimalToClient" ADD CONSTRAINT "_AnimalToClient_A_fkey" FOREIGN KEY ("A") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AnimalToClient" ADD CONSTRAINT "_AnimalToClient_B_fkey" FOREIGN KEY ("B") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- DropForeignKey (coluna clientId antiga do Animal, ja substituida pela _AnimalToClient acima)
ALTER TABLE "Animal" DROP CONSTRAINT "Animal_clientId_fkey";

-- DropIndex
DROP INDEX "Animal_clientId_idx";

-- DropColumn
ALTER TABLE "Animal" DROP COLUMN "clientId";

-- ---- Cobrancas avulsas (ex: acompanhamento em campeonato, parcelavel) ----

-- CreateTable
CREATE TABLE "Charge" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "installmentsCount" INTEGER NOT NULL DEFAULT 1,
    "firstDueDate" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Charge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChargeItem" (
    "id" TEXT NOT NULL,
    "chargeId" TEXT NOT NULL,
    "animalId" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "ChargeItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChargeInstallment" (
    "id" TEXT NOT NULL,
    "chargeId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "dueDate" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "transactionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChargeInstallment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Charge_clientId_idx" ON "Charge"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "ChargeItem_chargeId_animalId_key" ON "ChargeItem"("chargeId", "animalId");

-- CreateIndex
CREATE INDEX "ChargeItem_animalId_idx" ON "ChargeItem"("animalId");

-- CreateIndex
CREATE UNIQUE INDEX "ChargeInstallment_transactionId_key" ON "ChargeInstallment"("transactionId");

-- CreateIndex
CREATE INDEX "ChargeInstallment_chargeId_idx" ON "ChargeInstallment"("chargeId");

-- AddForeignKey
ALTER TABLE "Charge" ADD CONSTRAINT "Charge_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeItem" ADD CONSTRAINT "ChargeItem_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "Charge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeItem" ADD CONSTRAINT "ChargeItem_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeInstallment" ADD CONSTRAINT "ChargeInstallment_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "Charge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargeInstallment" ADD CONSTRAINT "ChargeInstallment_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;
