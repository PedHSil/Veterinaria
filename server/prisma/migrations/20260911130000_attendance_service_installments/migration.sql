-- Servico de atendimento passa a poder ser parcelado (mesmo padrao de
-- Charge/ChargeInstallment): o valor e dividido em N parcelas mensais a
-- partir de firstDueDate, cada uma virando sua propria Transaction no
-- Financeiro.
ALTER TABLE "AttendanceService" ADD COLUMN "installmentsCount" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "AttendanceService" ADD COLUMN "firstDueDate" TEXT;

-- CreateTable
CREATE TABLE "AttendanceServiceInstallment" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "dueDate" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "transactionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceServiceInstallment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceServiceInstallment_transactionId_key" ON "AttendanceServiceInstallment"("transactionId");

-- CreateIndex
CREATE INDEX "AttendanceServiceInstallment_serviceId_idx" ON "AttendanceServiceInstallment"("serviceId");

-- AddForeignKey
ALTER TABLE "AttendanceServiceInstallment" ADD CONSTRAINT "AttendanceServiceInstallment_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "AttendanceService"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceServiceInstallment" ADD CONSTRAINT "AttendanceServiceInstallment_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Transaction passa a poder ter mais de uma linha ATENDIMENTO por
-- atendimento (uma por parcela de cada servico), entao a constraint unica
-- antiga (1 transacao agregada por atendimento) precisa virar um indice
-- normal, so pra continuar rapido de filtrar/consultar.
DROP INDEX "Transaction_visitAttendanceId_origin_key";
CREATE INDEX "Transaction_visitAttendanceId_origin_idx" ON "Transaction"("visitAttendanceId", "origin");
