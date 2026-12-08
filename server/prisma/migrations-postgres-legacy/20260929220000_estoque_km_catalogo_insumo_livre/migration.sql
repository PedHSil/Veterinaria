-- Estoque: quantidade decimal (suporta uso fracionado, ex: 0.75 ml de um
-- medicamento - ver AttendanceSupply.quantity) e numero de lote opcional.
ALTER TABLE "InventoryItem" ALTER COLUMN "quantity" TYPE DOUBLE PRECISION;
ALTER TABLE "InventoryItem" ADD COLUMN "batchNumber" TEXT NOT NULL DEFAULT '';

-- Insumo de atendimento: quantidade decimal, e insumo nao cadastrado no
-- estoque (inventoryItemId nulo + nome/unidade digitados na hora).
ALTER TABLE "AttendanceSupply" ALTER COLUMN "quantity" TYPE DOUBLE PRECISION;
ALTER TABLE "AttendanceSupply" ALTER COLUMN "inventoryItemId" DROP NOT NULL;
ALTER TABLE "AttendanceSupply" ADD COLUMN "customName" TEXT;
ALTER TABLE "AttendanceSupply" ADD COLUMN "customUnit" TEXT;

-- Quilometragem rodada, lancada como um AttendanceService especial
-- (isKm=true) que nunca vira Transaction propria - ver comentario no
-- schema e rota PATCH /visits/:id/attendance/:animalId/km/:serviceId.
ALTER TABLE "AttendanceService" ADD COLUMN "isKm" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "AttendanceService" ADD COLUMN "kmDistance" TEXT;
ALTER TABLE "AttendanceService" ADD COLUMN "kmMergedNote" TEXT;

-- CreateTable
CREATE TABLE "ServiceCatalog" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceCatalog_pkey" PRIMARY KEY ("id")
);

-- Catalogo de servicos com valor fixo - vinculo opcional do servico do
-- atendimento com o item do catalogo que definiu o valor (ver comentario
-- no schema).
ALTER TABLE "AttendanceService" ADD COLUMN "catalogId" TEXT;
CREATE INDEX "AttendanceService_catalogId_idx" ON "AttendanceService"("catalogId");
ALTER TABLE "AttendanceService" ADD CONSTRAINT "AttendanceService_catalogId_fkey" FOREIGN KEY ("catalogId") REFERENCES "ServiceCatalog"("id") ON DELETE SET NULL ON UPDATE CASCADE;
