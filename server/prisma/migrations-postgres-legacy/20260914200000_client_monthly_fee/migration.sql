-- Mensalidade por cliente: valor cobrado enquanto o cliente estiver ATIVO
-- (ver Client.monthlyFee no schema.prisma). "0" = sem mensalidade
-- configurada.
ALTER TABLE "Client" ADD COLUMN "monthlyFee" TEXT NOT NULL DEFAULT '0';

-- Nova origem de transacao pra identificar lancamentos de mensalidade
-- gerados automaticamente (ver src/jobs/generateMonthlyFees.ts).
ALTER TYPE "TransactionOrigin" ADD VALUE 'MENSALIDADE';
