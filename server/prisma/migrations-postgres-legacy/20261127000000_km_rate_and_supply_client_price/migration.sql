-- Valor fixo por km (Configurações da clínica), pra sugerir ao preencher
-- km pendente em Financeiro, sem precisar digitar toda vez.
ALTER TABLE "ClinicSettings" ADD COLUMN "kmRate" TEXT NOT NULL DEFAULT '0';

-- Snapshot do valor de venda do insumo (ou o valor digitado, se avulso) no
-- momento do uso - vira cobrança pro cliente (Transaction RECEITA/INSUMOS),
-- separado do unitCost (custo interno, Transaction DESPESA/INSUMOS).
ALTER TABLE "AttendanceSupply" ADD COLUMN "clientPrice" TEXT NOT NULL DEFAULT '0';
