-- Novos campos de avaliacao locomotora no atendimento (VisitAttendance):
-- Dente, Trote Frio, Trote em Circulo, Palpacoes (tendoes/ligamentos/coluna),
-- Flexoes, Trabalho Montado. Todos texto livre, opcionais (default vazio) -
-- ver src/routes/visits.ts e src/pdf/visitPdf.ts.

ALTER TABLE "VisitAttendance" ADD COLUMN "dente" TEXT NOT NULL DEFAULT '';
ALTER TABLE "VisitAttendance" ADD COLUMN "troteFrio" TEXT NOT NULL DEFAULT '';
ALTER TABLE "VisitAttendance" ADD COLUMN "troteCirculo" TEXT NOT NULL DEFAULT '';
ALTER TABLE "VisitAttendance" ADD COLUMN "palpacoes" TEXT NOT NULL DEFAULT '';
ALTER TABLE "VisitAttendance" ADD COLUMN "flexoes" TEXT NOT NULL DEFAULT '';
ALTER TABLE "VisitAttendance" ADD COLUMN "trabalhoMontado" TEXT NOT NULL DEFAULT '';
